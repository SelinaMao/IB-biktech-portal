"use client";

import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import MenuList from "@mui/material/MenuList";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Bell, ChevronLeft } from "lucide-react";
import { keyframes } from "@mui/material/styles";
import { useTopBar } from "./TopBarContext";
import { useAuth } from "@/features/auth";
import { useLocale, type Locale } from "@/i18n";
import { useAppSelector } from "@/store/hooks";
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH, TOPBAR_HEIGHT } from "@/theme/layout";
import { palette } from "@/theme/palette";
import {
  CheckRounded,
  ChevronRightRounded,
  KeyboardArrowDownRounded,
  LockOutlined,
  NotificationsNoneRounded,
  PersonOutlineRounded,
  SettingsOutlined,
  TranslateRounded,
  TuneRounded,
} from "@mui/icons-material";

import ProfilePanel from "./ProfilePanel";
import {
  NotificationPopover,
  AllNotificationsDialog,
  INITIAL_NOTIFICATIONS,
  type NotificationItem,
} from "@/features/notification";
const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";

const fadeIn = keyframes`
  from { opacity: 0; transform: scale(1); }
  to   { opacity: 1; transform: scale(1); }
`;
const ROUTE_TITLES: { prefix: string; title: string; subPrefix?: string }[] = [
  { prefix: "/dashboard", title: "Dashboard" },
  { prefix: "/transfer", title: "Transfer" },
  { prefix: "/approval", title: "Approvals" },
  { prefix: "/approval-workflow/requests", title: "Approvals" },
  { prefix: "/approval-workflow/approvers", title: "Approver" },
  { prefix: "/approval-workflow", title: "Approval Matrix" },
  { prefix: "/account", title: "Accounts" },
  { prefix: "/loan", title: "Loan" },
  { prefix: "/limits", title: "Limits" },
  { prefix: "/users", title: "Users" },
  { prefix: "/rbac", title: "Roles & Permissions" },
  { prefix: "/help", title: "Help & Support" },
  { prefix: "/payment/schedule", title: "Schedule" },
  { prefix: "/payment/mobile-topup", title: "Payment", subPrefix: "Mobile Top-up" },
  { prefix: "/payment/bill-payment", title: "Payment", subPrefix: "Bill Payment" },
  { prefix: "/payment", title: "Payments" },
  { prefix: "/schedule", title: "Schedule" },
  { prefix: "/schedules", title: "Schedule" },
  { prefix: "/payroll", title: "Payroll" },
  { prefix: "/merchant", title: "Merchant" },
  { prefix: "/components", title: "Components" },
];

export type PortalTopBarProps = {
  collapsed: boolean;
  onToggleSidebar: () => void;
  hideAmount?: boolean;
  onToggleHideAmount?: () => void;
  title?: string;
};

/**
 * Top bar: Left panel toggle icon + BiKTECH Solution logo.
 * Right: Notification bell · Language switcher · User profile.
 */
export default function PortalTopBar({
  collapsed,
  onToggleSidebar,
  title: customTitle,
}: PortalTopBarProps) {
  const t = useTranslations("topbar");
  const pathname = usePathname();
  const pageTitle = useMemo(() => {
    if (customTitle) return customTitle;
    if (!pathname) return "";
    const matched = ROUTE_TITLES.find((r) => pathname.startsWith(r.prefix));
    return matched ? matched.title : "";
  }, [pathname, customTitle]);
  const router = useRouter();
  const { breadcrumb } = useTopBar();

  const handleBack = () => {
    if (breadcrumb?.onBack) {
      breadcrumb.onBack();
    } else if (breadcrumb?.backHref) {
      router.push(breadcrumb.backHref);
    } else {
      router.back();
    }
  };

  const { logout } = useAuth();
  const user = useAppSelector((state) => state.auth.user);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [notifAnchorEl, setNotifAnchorEl] = useState<null | HTMLElement>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [viewAllOpen, setViewAllOpen] = useState(false);
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const [settingsAnchorEl, setSettingsAnchorEl] = useState<null | HTMLElement>(null);
  const [languageAnchorEl, setLanguageAnchorEl] = useState<null | HTMLElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const closeSettingsTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeLanguageTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { locale, setLocale, languages } = useLocale();

  const cancelCloseSettings = () => {
    if (closeSettingsTimeout.current) {
      clearTimeout(closeSettingsTimeout.current);
      closeSettingsTimeout.current = null;
    }
  };
  const openSettingsSubmenu = (e: React.MouseEvent<HTMLElement>) => {
    cancelCloseSettings();
    setSettingsAnchorEl(e.currentTarget);
  };
  const scheduleCloseSettingsSubmenu = () => {
    closeSettingsTimeout.current = setTimeout(() => setSettingsAnchorEl(null), 150);
  };

  const cancelCloseLanguage = () => {
    if (closeLanguageTimeout.current) {
      clearTimeout(closeLanguageTimeout.current);
      closeLanguageTimeout.current = null;
    }
  };
  const openLanguageSubmenu = (e: React.MouseEvent<HTMLElement>) => {
    cancelCloseLanguage();
    setLanguageAnchorEl(e.currentTarget);
  };
  const scheduleCloseLanguageSubmenu = () => {
    closeLanguageTimeout.current = setTimeout(() => setLanguageAnchorEl(null), 150);
  };

  const closeUserMenu = () => {
    setAnchorEl(null);
    setSettingsAnchorEl(null);
    setLanguageAnchorEl(null);
  };

  const initials = (user?.name ?? "RS")
    .split(" ")
    .map((part: string) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const roleName = (user?.roles?.[0]?.name || "Admin")
    .replace(/\bcorporate\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "#FFFFFF",
        color: "text.primary",
        borderBottom: `1px solid ${palette.slate[200]}`,
        zIndex: (theme) => theme.zIndex.appBar,
      }}
    >
      <Toolbar
        disableGutters
        sx={{
          minHeight: `${TOPBAR_HEIGHT}px !important`,
          pr: { xs: 2, sm: 3 },
          display: "flex",
          alignItems: "center",
        }}
      >
        {/* Left Side: Toggle Icon + Logo + Full-Height Vertical Ruler to the right of logo */}
        <Box
          sx={{
            width: {
              xs: "auto",
              sm: `${collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH}px`,
            },
            minWidth: {
              xs: 0,
              sm: `${collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH}px`,
            },
            maxWidth: {
              xs: "none",
              sm: `${collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH}px`,
            },
            boxSizing: "border-box",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: `${TOPBAR_HEIGHT}px`,
            px: collapsed ? 1 : { xs: 2, sm: 1 },
            flexShrink: 0,
            transition: "width 200ms ease, min-width 200ms ease, max-width 200ms ease, padding 200ms ease",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              cursor: "pointer",
              overflow: "hidden",
              p: collapsed ? 1 : { xs: 2, sm: 6 },
              transition: `padding 0.5s ${EASE}`,
            }}
            onClick={() => router.push("/dashboard")}
          >
            {collapsed ? (
              <Box key="collapsed" sx={{ display: "flex", animation: `${fadeIn} 0.9s ${EASE}` }}>
                <Image
                  src="/branding/BikTech Official Logo 2.png"
                  alt="BiKTECH"
                  width={50}
                  height={50}
                  style={{
                    marginLeft: "10px",
                    height: "50px",
                    width: "50px",
                    objectFit: "contain",
                  }}
                  priority
                />
              </Box>
            ) : (
              <Box key="expanded" sx={{ display: "flex", animation: `${fadeIn} 0.9s ${EASE}` }}>
                <Image
                  src="/branding/BiKTECH.png"
                  alt="BiKTECH Solution"
                  width={140}
                  height={28}
                  style={{
                    height: "28px",
                    width: "auto",
                    objectFit: "contain",
                  }}
                  priority
                />
              </Box>
            )}
          </Box>
          <IconButton
            edge="start"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
            disableRipple
            sx={{
              marginTop: "2px",
              marginLeft: collapsed ? "5px" : "10px",
              p: 0,
              color: palette.slate[700],
              borderRadius: "8px",
              flexShrink: 0,
              transition: `margin-left 0.9s ${EASE}`,
            }}
          >
            <Box
              key={collapsed ? "collapsed" : "expanded"}
              sx={{ display: "flex", animation: `${fadeIn} 0.9s ${EASE}` }}
            >
              {collapsed ? (
                <Image
                  src="/assets/icons/double_arrow_left.svg"
                  alt="expand sidebar"
                  width={140}
                  height={28}
                  style={{ height: "22px", width: "auto", objectFit: "contain" }}
                  priority
                />
              ) : (
                <Image
                  src="/assets/icons/double_arrow_right.svg"
                  alt="collapse sidebar"
                  width={140}
                  height={28}
                  style={{ height: "28px", width: "auto", objectFit: "contain" }}
                  priority
                />
              )}
            </Box>
          </IconButton>
        </Box>

        <Divider
          orientation="vertical"
          flexItem
          sx={{
            display: { xs: "none", sm: "block" },
            alignSelf: "center",
            width: "1.5px",
            height: 55,
            my: 0,
            bgcolor: "#D1D5DB",
            borderColor: "#D1D5DB",
            border: "none",
          }}
        />

        {/* Page / Section Title or Breadcrumbs */}
        {breadcrumb ? (
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ pl: 2.5 }}>
            {/* Circular Back Button */}
            <IconButton
              size="small"
              onClick={handleBack}
              aria-label="Back"
              sx={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                bgcolor: "#EEF2F6",
                color: "#334155",
                p: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background-color 0.15s ease",
                "&:hover": {
                  bgcolor: "#E2E8F0",
                },
              }}
            >
              <ChevronLeft size={18} />
            </IconButton>

            {/* Prefix (e.g. Accounts) */}
            <Typography
              onClick={handleBack}
              sx={{
                fontSize: "15px",
                fontWeight: 500,
                color: "#94A3B8",
                cursor: "pointer",
                lineHeight: 1.2,
                "&:hover": {
                  color: "#0F172A",
                },
              }}
            >
              {breadcrumb.prefix}
            </Typography>

            {/* Separator Slash */}
            <Typography
              sx={{
                fontSize: "16px",
                color: "#94A3B8",
                fontWeight: 400,
                lineHeight: 1,
                userSelect: "none",
              }}
            >
              /
            </Typography>

            {/* SubPrefix (e.g. Account Information) */}
            <Typography
              sx={{
                fontSize: "17px",
                fontWeight: 700,
                color: "#0F172A",
                lineHeight: 1.2,
                whiteSpace: "nowrap",
              }}
            >
              {breadcrumb.subPrefix}
            </Typography>
          </Stack>
        ) : pageTitle ? (
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ pl: 2.5 }}>
            <Typography
              sx={{
                padding: "10px",
                fontSize: "17px",
                fontWeight: 700,
                color: "#0F172A",
                lineHeight: 1.2,
                whiteSpace: "nowrap",
              }}
            >
              {pageTitle}
            </Typography>
          </Stack>
        ) : null}

        <Box sx={{ flex: 1 }} />

        {/* Right Side: Notification + Language + Profile */}
        <Stack direction="row" alignItems="center" spacing={2}>
          {/* Notification Bell */}
          <Box
            onClick={(e) => setNotifAnchorEl(e.currentTarget)}
            sx={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              bgcolor: palette.slate[100],
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              position: "relative",
              transition: "background-color 0.15s ease",
              "&:hover": {
                bgcolor: palette.slate[200],
              },
            }}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <Box
                sx={{
                  position: "absolute",
                  top: -2,
                  right: -2,
                  minWidth: 18,
                  height: 18,
                  borderRadius: "50%",
                  bgcolor: "#E11D48",
                  color: "#FFFFFF",
                  fontSize: 10,
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  px: 0.5,
                  border: "2px solid #FFFFFF",
                }}
              >
                {unreadCount}
              </Box>
            )}
          </Box>

          <NotificationPopover
            open={Boolean(notifAnchorEl)}
            anchorEl={notifAnchorEl}
            onClose={() => setNotifAnchorEl(null)}
            notifications={notifications}
            onMarkAllAsRead={() => {
              setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
            }}
            onItemClick={(item) => {
              setNotifications((prev) =>
                prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
              );
            }}
            onViewAll={() => {
              setNotifAnchorEl(null);
              setViewAllOpen(true);
            }}
          />

          {/* User Profile */}
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              cursor: "pointer",
              gap: 1.25,
            }}
            onClick={(e) => setAnchorEl(e.currentTarget)}
          >
            <Avatar
              sx={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                bgcolor: "#E2E8F0",
                color: "#1E293B",
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {initials || "RS"}
            </Avatar>

            <Box sx={{ display: { xs: "none", md: "block" }, lineHeight: 1.2 }}>
              <Typography
                sx={{
                  fontWeight: 700,
                  color: palette.slate[900],
                  fontSize: 13,
                  lineHeight: 1.2,
                }}
              >
                Shiiping co., ltd
              </Typography>
              <Typography
                sx={{
                  fontSize: 11,
                  color: palette.slate[500],
                  lineHeight: 1.2,
                  mt: 0.25,
                }}
              >
                {user?.name || "-"}
                {/* {user?.name || "-"} - {roleName} */}
              </Typography>
            </Box>

            <KeyboardArrowDownRounded
              fontSize="small"
              sx={{ color: palette.slate[500], display: { xs: "none", md: "block" } }}
            />
          </Stack>

          {/* User Menu Dropdown */}
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={closeUserMenu}
            disableAutoFocusItem
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            slotProps={{
              paper: {
                elevation: 0,
                sx: {
                  mt: 1,
                  minWidth: 224,
                  border: "1px solid",
                  borderColor: "divider",
                  boxShadow: "0 6px 16px rgba(16,24,40,0.08)",
                  borderRadius: "16px",
                  overflow: "hidden",
                  ul: { py: 0 },
                },
              },
            }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
          >
            <MenuItem
              sx={{ py: 1.5, gap: 1.25 }}
              onClick={() => {
                closeUserMenu();
                setProfileOpen(true);
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 32,
                  color: palette.slate[700],
                }}
              >
                <PersonOutlineRounded fontSize="small" />
              </ListItemIcon>
              <Box component="span" sx={{ flex: 1, fontSize: 14 }}>
                {t("profile")}
              </Box>
              <ChevronRightRounded fontSize="small" sx={{ color: "text.secondary" }} />
            </MenuItem>

            <MenuItem
              sx={{
                py: 1.5,
                gap: 1.25,
                bgcolor: Boolean(languageAnchorEl) ? "action.hover" : undefined,
              }}
              onMouseEnter={openLanguageSubmenu}
              onMouseLeave={scheduleCloseLanguageSubmenu}
              onClick={openLanguageSubmenu}
            >
              <ListItemIcon
                sx={{
                  minWidth: 32,
                  color: palette.slate[700],
                }}
              >
                <TranslateRounded fontSize="small" />
              </ListItemIcon>
              <Box component="span" sx={{ flex: 1, fontSize: 14 }}>
                {t("language")}
              </Box>
              <ChevronRightRounded fontSize="small" sx={{ color: "text.secondary" }} />
            </MenuItem>

            <MenuItem
              sx={{
                py: 1.5,
                gap: 1.25,
                bgcolor: Boolean(settingsAnchorEl) ? "action.hover" : undefined,
              }}
              onMouseEnter={openSettingsSubmenu}
              onMouseLeave={scheduleCloseSettingsSubmenu}
              onClick={openSettingsSubmenu}
            >
              <ListItemIcon
                sx={{
                  minWidth: 32,
                  color: palette.slate[700],
                }}
              >
                <SettingsOutlined fontSize="small" />
              </ListItemIcon>
              <Box component="span" sx={{ flex: 1, fontSize: 14 }}>
                {t("settings")}
              </Box>
              <ChevronRightRounded fontSize="small" sx={{ color: "text.secondary" }} />
            </MenuItem>

            <MenuItem sx={{ py: 1.5, gap: 1.25 }} onClick={closeUserMenu}>
              <ListItemIcon
                sx={{
                  minWidth: 32,
                  color: palette.slate[700],
                }}
              >
                <LockOutlined fontSize="small" />
              </ListItemIcon>
              <Box component="span" sx={{ flex: 1, fontSize: 14 }}>
                {t("changePassword")}
              </Box>
              <ChevronRightRounded fontSize="small" sx={{ color: "text.secondary" }} />
            </MenuItem>

            <Divider sx={{ my: 0.5 }} />

            <MenuItem
              sx={{ py: 1.5, gap: 1.25, color: "error.main" }}
              onClick={() => {
                closeUserMenu();
                void logout();
              }}
            >
              <ListItemIcon sx={{ minWidth: 32, color: "inherit" }}>
                <LogoutOutlinedIcon fontSize="small" />
              </ListItemIcon>
              <Box component="span" sx={{ fontSize: 14, fontWeight: 500 }}>
                {t("logout")}
              </Box>
            </MenuItem>
          </Menu>

          {/* Settings Submenu */}
          <Popper
            open={Boolean(anchorEl) && Boolean(settingsAnchorEl)}
            anchorEl={settingsAnchorEl}
            placement="right-start"
            modifiers={[{ name: "offset", options: { offset: [0, 8] } }]}
            sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
          >
            <Paper
              elevation={0}
              onMouseEnter={cancelCloseSettings}
              onMouseLeave={scheduleCloseSettingsSubmenu}
              sx={{
                minWidth: 240,
                border: "1px solid",
                borderColor: "divider",
                boxShadow: "0 6px 16px rgba(16,24,40,0.08)",
                borderRadius: "16px",
                overflow: "hidden",
              }}
            >
              <MenuList sx={{ py: 0 }}>
                <MenuItem
                  sx={{ py: 1.5, gap: 1.25 }}
                  onClick={() => {
                    closeUserMenu();
                    router.push("/limits");
                  }}
                >
                  <ListItemIcon>
                    <TuneRounded fontSize="small" />
                  </ListItemIcon>
                  <Box component="span" sx={{ flex: 1 }}>
                    {t("limitManagement")}
                  </Box>
                  <ChevronRightRounded fontSize="small" sx={{ color: "text.secondary" }} />
                </MenuItem>
                <MenuItem
                  sx={{ py: 1.5, gap: 1.25 }}
                  onClick={() => {
                    closeUserMenu();
                    setViewAllOpen(true);
                  }}
                >
                  <ListItemIcon>
                    <NotificationsNoneRounded fontSize="small" />
                  </ListItemIcon>
                  <Box component="span" sx={{ flex: 1 }}>
                    {t("notificationsManagement")}
                  </Box>
                  <ChevronRightRounded fontSize="small" sx={{ color: "text.secondary" }} />
                </MenuItem>
              </MenuList>
            </Paper>
          </Popper>

          {/* Language Submenu */}
          <Popper
            open={Boolean(anchorEl) && Boolean(languageAnchorEl)}
            anchorEl={languageAnchorEl}
            placement="right-start"
            modifiers={[{ name: "offset", options: { offset: [0, 8] } }]}
            sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
          >
            <Paper
              elevation={0}
              onMouseEnter={cancelCloseLanguage}
              onMouseLeave={scheduleCloseLanguageSubmenu}
              sx={{
                minWidth: 200,
                border: "1px solid",
                borderColor: "divider",
                boxShadow: "0 6px 16px rgba(16,24,40,0.08)",
                borderRadius: "16px",
                overflow: "hidden",
              }}
            >
              <MenuList sx={{ py: 0 }}>
                {(Object.keys(languages) as Locale[]).map((key) => (
                  <MenuItem
                    key={key}
                    selected={locale === key}
                    sx={{ py: 1.5, gap: 1.25 }}
                    onClick={() => {
                      setLocale(key);
                      closeUserMenu();
                    }}
                  >
                    <Box
                      component="img"
                      src={languages[key].flag}
                      alt={languages[key].short}
                      sx={{
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        objectFit: "cover",
                      }}
                    />
                    <Box component="span" sx={{ flex: 1, fontSize: 14, fontWeight: locale === key ? 600 : 500 }}>
                      {languages[key].label}
                    </Box>
                    {locale === key && <CheckRounded fontSize="small" sx={{ color: "primary.main" }} />}
                  </MenuItem>
                ))}
              </MenuList>
            </Paper>
          </Popper>
        </Stack>
      </Toolbar>

      <ProfilePanel open={profileOpen} onClose={() => setProfileOpen(false)} />

      <AllNotificationsDialog
        open={viewAllOpen}
        onClose={() => setViewAllOpen(false)}
        notifications={notifications}
        onMarkAllAsRead={() => {
          setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
        }}
        onItemClick={(item) => {
          setNotifications((prev) =>
            prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
          );
        }}
      />
    </AppBar>
  );
}
