import type { ObjectSchema } from 'yup';

/** Strips all whitespace (not just leading/trailing) from a number-like input, e.g. a pasted account or ID number. */
export const stripSpaces = (value: string): string => value.replace(/\s+/g, "");

/** Removes standalone "SME" tokens from display labels without leaving extra spaces. */
export const stripSmeText = (value: string): string =>
  value
    .replace(/\bSME\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

/** Removes "SME" segments from permission/function codes for display only. */
export const stripSmeCode = (code: string): string =>
  code.replace(/_?SME_?/gi, (match) => (match.startsWith("_") && match.endsWith("_") ? "_" : ""));

export const getYupDefaults = <Schema extends ObjectSchema<object>>(
  formSchema: Schema,
) => {
  return Object.fromEntries(
    Object.entries(formSchema.fields).map(([key, value]) => [
      key,
      (value as { getDefault?: () => unknown }).getDefault?.(),
    ]),
  );
};
