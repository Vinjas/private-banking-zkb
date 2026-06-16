import { useMemo, useState } from "react";

import type { MemberScope } from "./api/types";
import { useImportZkbStatement } from "./api/mutations";
import { useHouseholdMembers } from "./api/queries";
import { AppShell, type AppRoute, type MemberSelection } from "./features/app/AppShell";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { ImportPage } from "./features/import/ImportPage";
import { PlanningPage } from "./features/planning/PlanningPage";
import { HouseholdSettingsPage } from "./features/settings/HouseholdSettingsPage";
import { TransactionsPage } from "./features/transactions/TransactionsPage";
import { WealthPage } from "./features/wealth/WealthPage";
import { translations, type Locale } from "./i18n/translations";
import { currentPeriodKey } from "./lib/format";

export function App() {
  const [activeRoute, setActiveRoute] = useState<AppRoute>("dashboard");
  const [planningInitialView, setPlanningInitialView] = useState<"overview" | "spending" | "savings" | "forecast">("overview");
  const [locale, setLocale] = useState<Locale>("en");
  const [memberSelection, setMemberSelection] = useState<MemberSelection>("household");
  const [selectedImportFileName, setSelectedImportFileName] = useState<string | null>(null);
  const membersQuery = useHouseholdMembers();
  const importMutation = useImportZkbStatement();
  const members = membersQuery.data ?? [];
  const t = translations[locale];

  const memberScope: MemberScope = memberSelection === "household" ? "household" : "member";
  const memberId = memberScope === "member" ? memberSelection : null;
  const memberLabel = useMemo(() => {
    if (memberSelection === "household") return t.household;
    return members.find((member) => member.id === memberSelection)?.displayName ?? t.members;
  }, [memberSelection, members, t.household, t.members]);

  const handleZkbImportFile = (file: File) => {
    setSelectedImportFileName(file.name);
    setActiveRoute("import");
    importMutation.mutate(file);
  };

  return (
    <AppShell
      activeRoute={activeRoute}
      locale={locale}
      memberSelection={memberSelection}
      members={members}
      onLocaleChange={setLocale}
      onMemberSelectionChange={setMemberSelection}
      onRouteChange={(route) => {
        if (route === "planning") {
          setPlanningInitialView("overview");
        }
        setActiveRoute(route);
      }}
    >
      {activeRoute === "dashboard" ? (
        <DashboardPage
          locale={locale}
          memberId={memberId}
          memberLabel={memberLabel}
          memberScope={memberScope}
          members={members}
          onImportClick={() => setActiveRoute("import")}
          onImportFile={handleZkbImportFile}
          onForecastClick={() => {
            setPlanningInitialView("forecast");
            setActiveRoute("planning");
          }}
          onTransactionsClick={() => setActiveRoute("transactions")}
          onWealthClick={() => setActiveRoute("wealth")}
          importPending={importMutation.isPending}
          period={currentPeriodKey()}
        />
      ) : null}
      {activeRoute === "planning" ? (
        <PlanningPage
          initialView={planningInitialView}
          locale={locale}
          memberId={memberId}
          memberScope={memberScope}
        />
      ) : null}
      {activeRoute === "transactions" ? (
        <TransactionsPage
          locale={locale}
          memberId={memberId}
          memberScope={memberScope}
          members={members}
        />
      ) : null}
      {activeRoute === "import" ? (
        <ImportPage
          importErrorMessage={importMutation.isError ? importMutation.error.message : null}
          importPending={importMutation.isPending}
          importSummary={importMutation.data ?? null}
          locale={locale}
          onFileSelected={handleZkbImportFile}
          onReviewTransactions={() => setActiveRoute("transactions")}
          selectedFileName={selectedImportFileName}
        />
      ) : null}
      {activeRoute === "wealth" ? (
        <WealthPage
          locale={locale}
          memberId={memberId}
          memberScope={memberScope}
          members={members}
        />
      ) : null}
      {activeRoute === "members" ? (
        <HouseholdSettingsPage locale={locale} members={members} />
      ) : null}
    </AppShell>
  );
}
