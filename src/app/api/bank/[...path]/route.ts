import { coreFetch } from "../../_lib/core-client";
import { getAccessToken } from "../../_lib/session-cookies";
import { badUpstreamResponse, notAuthenticatedResponse } from "../../_lib/error-response";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, defaultLocale } from "@/i18n/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PUBLIC_PATHS = ["otp/verify", "otp/resend"];

/**
 * Transparent bank-API passthrough — the data layer's base URL is `/api/bank`.
 *
 * Every browser data call lands here. We read the bearer token from the
 * httpOnly cookie (server-side), attach the gateway client credentials, and
 * forward upstream. This is what keeps tokens + secrets out of the browser
 * while requiring zero per-endpoint changes in the app.
 */
async function handler(
  request: Request,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params;
  const token = await getAccessToken();

  // Public paths (OTP verify/resend during login/signup) don't need a token.
  const isPublicPath = PUBLIC_PATHS.includes((path ?? []).join("/"));

  if (!token && !isPublicPath) {
    return notAuthenticatedResponse();
  }

  // The portal's own locale, not the browser's: the switcher writes it to this cookie.
  const locale = (await cookies()).get(LOCALE_COOKIE)?.value ?? defaultLocale;

  // Preserve any query parameters (pagination, search, filter)
  const { search } = new URL(request.url);
  const pathString = (path ?? []).join("/") + search;

  // Pass multipart files through without parsing or changing their boundary.
  let body: unknown = undefined;
  const contentType = request.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    try {
      body = await request.json();
    } catch {
      // Ignore if body is empty or malformed
    }
  } else if (contentType?.includes("multipart/form-data")) {
    body = await request.formData();
  }

  // ADR-004: forward the browser's `Idempotency-Key` header to core unchanged.
  // payment-service's IdempotencyKeyFilter reads this and returns
  // 400 IDEMPOTENCY_KEY_MISSING when a guarded path is called without it. The
  // header is per-submit (minted by `useIdempotencyKey` on the client); the BFF
  // adds no retry logic of its own, so it only needs to pass the key through.
  const idempotencyKey = request.headers.get("idempotency-key") ?? undefined;

  try {
    const upstream = await coreFetch(pathString, {
      method: request.method,
      body,
      accessToken: token,
      acceptLanguage: locale,
      idempotencyKey,
    });

    const responseHeaders = new Headers(upstream.headers);
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");
    responseHeaders.delete("transfer-encoding");

    const responseContentType = upstream.headers
      .get("content-type")
      ?.split(";", 1)[0]
      .trim()
      .toLowerCase();
    const isJsonResponse =
      responseContentType === "application/json" ||
      responseContentType?.endsWith("+json");

    if (isJsonResponse) {
      const responseText = await upstream.text();
      if (!upstream.ok) {
        console.error(
          `[BFF] Upstream ${request.method} ${pathString} returned ${upstream.status}:`,
          responseText,
          "request:",
          body instanceof FormData ? "[multipart form data]" : JSON.stringify(body),
        );
      }
      if (responseText.trim()) {
        try {
          JSON.parse(responseText);
        } catch {
          console.error(
            `[BFF] Core returned invalid JSON for ${request.method} ${pathString} (${upstream.status})`,
          );
          return badUpstreamResponse(
            "The bank service returned an invalid response. Please try again later.",
          );
        }
      }
      return new Response(responseText, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders,
      });
    }

    if (!upstream.ok) {
      const text = await upstream.clone().text();
      console.error(
        `[BFF] Upstream ${request.method} ${pathString} returned ${upstream.status}:`,
        text,
        "request:",
        body instanceof FormData ? "[multipart form data]" : JSON.stringify(body),
      );
    }

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("[BFF] Upstream proxy error:", error);
    return badUpstreamResponse();
  }
}

export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
};
