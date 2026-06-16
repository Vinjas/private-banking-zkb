import type { ReactNode } from "react";
import {
  Bell,
  BarChart3,
  CircleDollarSign,
  Landmark,
  LayoutDashboard,
  UserRound,
  UploadCloud,
  WalletCards,
  type LucideIcon,
} from "lucide-react";

import { IconButton } from "../../components/ui/IconButton";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { localeLabels, translations, type Locale } from "../../i18n/translations";
import { cn } from "../../lib/cn";

export type AppRoute = "dashboard" | "planning" | "transactions" | "import" | "wealth" | "members";
export type MemberSelection = "household" | string;

type AppShellProps = {
  children: ReactNode;
  activeRoute: AppRoute;
  onRouteChange: (route: AppRoute) => void;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  memberSelection: MemberSelection;
  onMemberSelectionChange: (selection: MemberSelection) => void;
  members: Array<{ id: string; displayName: string }>;
};

export function AppShell({
  children,
  activeRoute,
  onRouteChange,
  locale,
  onLocaleChange,
  memberSelection,
  onMemberSelectionChange,
  members,
}: AppShellProps) {
  const t = translations[locale];
  const memberLabel =
    memberSelection === "household"
      ? t.household
      : members.find((member) => member.id === memberSelection)?.displayName ?? t.members;

  const navItems = [
    { route: "dashboard", label: t.overview, icon: LayoutDashboard },
    { route: "planning", label: t.planning, icon: BarChart3 },
    { route: "transactions", label: t.transactions, icon: WalletCards },
    { route: "import", label: t.importStatement, icon: UploadCloud },
    { route: "wealth", label: t.wealth, icon: Landmark },
  ] satisfies Array<{ route: AppRoute; label: string; icon: LucideIcon }>;

  const mobileNavItems = [
    { route: "dashboard", label: t.overview, icon: LayoutDashboard },
    { route: "planning", label: t.planning, icon: BarChart3 },
    { route: "transactions", label: t.transactions, icon: WalletCards },
    { route: "import", label: t.importStatement, icon: UploadCloud },
    { route: "wealth", label: t.wealth, icon: Landmark },
    { route: "members", label: t.members, icon: UserRound },
  ] satisfies Array<{ route: AppRoute; label: string; icon: LucideIcon }>;

  const memberSegments = [
    { value: "household", label: t.household },
    ...members.map((member) => ({ value: member.id, label: member.displayName })),
  ];

  return (
    <main className="min-h-screen bg-[var(--app-bg)] text-[var(--text-primary)]">
      <div className="app-background" aria-hidden="true" />
      <div className="mx-auto grid min-h-screen w-full max-w-[1440px] grid-cols-1 lg:grid-cols-[88px_1fr]">
        <aside className="sticky top-0 z-20 hidden h-screen justify-center px-4 py-6 lg:flex">
          <div className="grid h-full w-14 content-between rounded-full border border-[var(--stroke-subtle)] bg-[var(--rail-surface)] px-1.5 py-3 shadow-[var(--shadow-rail)] backdrop-blur-xl">
            <div className="grid justify-items-center gap-7">
              <button
                aria-label={t.privateBanking}
                className="grid h-11 w-11 place-items-center rounded-full bg-[var(--accent)] text-white shadow-[var(--shadow-action)]"
                type="button"
                onClick={() => onRouteChange("dashboard")}
              >
                <CircleDollarSign size={22} />
              </button>
              <nav className="grid gap-3" aria-label="Primary">
                {navItems.map((item) => (
                  <IconButton
                    className="h-11 w-11"
                    icon={<item.icon size={20} />}
                    key={item.route}
                    label={item.label}
                    onClick={() => onRouteChange(item.route)}
                    selected={activeRoute === item.route}
                    tooltipSide="left"
                  />
                ))}
              </nav>
            </div>
            <IconButton
              className="h-11 w-11"
              icon={<UserRound size={20} />}
              label={t.members}
              onClick={() => onRouteChange("members")}
              selected={activeRoute === "members"}
              tooltipSide="left"
            />
          </div>
        </aside>

        <section className="relative z-10 grid content-start gap-5 px-4 pb-24 pt-4 sm:px-6 md:px-8 lg:pb-8">
          <header className="sticky top-3 z-10 rounded-lg border border-[var(--stroke-subtle)] bg-[color-mix(in_srgb,var(--app-bg)_84%,transparent)] px-4 py-3 shadow-[var(--shadow-panel)] backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-[var(--surface-elevated)] text-[var(--accent-soft)] ring-1 ring-[var(--stroke-subtle)] lg:hidden">
                  <CircleDollarSign size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    {t.privateBanking}
                  </p>
                  <h1 className="truncate font-display text-xl font-semibold text-[var(--text-primary)] md:text-2xl">
                    {memberLabel} {t.dashboard}
                  </h1>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedControl
                  label={t.memberScope}
                  onChange={onMemberSelectionChange}
                  segments={memberSegments}
                  value={memberSelection}
                />
                <SegmentedControl
                  className="hidden sm:inline-flex"
                  label={t.language}
                  onChange={onLocaleChange}
                  segments={[
                    { value: "en", label: localeLabels.en },
                    { value: "es", label: localeLabels.es },
                    { value: "de", label: localeLabels.de },
                  ]}
                  value={locale}
                />
                <IconButton icon={<Bell size={18} />} label={t.notifications} />
              </div>
            </div>
          </header>

          {children}
        </section>

        <nav
          aria-label="Mobile primary"
          className="fixed inset-x-2 bottom-3 z-30 flex justify-between gap-1 rounded-full border border-[var(--stroke-subtle)] bg-[var(--surface-glass)] p-1.5 shadow-[var(--shadow-floating)] backdrop-blur-xl sm:inset-x-3 sm:gap-2 sm:p-2 lg:hidden"
        >
          {mobileNavItems.map((item) => (
            <IconButton
              className={cn("h-10 w-10 sm:h-11 sm:w-11")}
              icon={<item.icon size={20} />}
              key={item.route}
              label={item.label}
              onClick={() => onRouteChange(item.route)}
              selected={activeRoute === item.route}
            />
          ))}
        </nav>
      </div>
    </main>
  );
}
