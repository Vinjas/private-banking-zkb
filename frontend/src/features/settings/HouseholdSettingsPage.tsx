import { useEffect, useState } from "react";

import { useUpdateHouseholdMember } from "../../api/mutations";
import type { HouseholdMember } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { Surface } from "../../components/ui/Surface";
import { TextField } from "../../components/ui/TextField";
import { translations, type Locale } from "../../i18n/translations";
import { cn } from "../../lib/cn";

type HouseholdSettingsPageProps = {
  locale: Locale;
  members: HouseholdMember[];
};

const colorPresets = ["#60a5fa", "#f472b6", "#55d8a4", "#f5bd4f", "#a78bfa", "#fb7185"];

export function HouseholdSettingsPage({ locale, members }: HouseholdSettingsPageProps) {
  const t = translations[locale];

  return (
    <div className="grid gap-4">
      <Surface className="grid gap-1">
        <p className="text-lg font-semibold text-[var(--text-primary)]">{t.householdSettings}</p>
        <p className="text-sm text-[var(--text-secondary)]">{t.configureMembers}</p>
      </Surface>

      <div className="grid gap-4 xl:grid-cols-2">
        {members.map((member) => (
          <MemberForm key={member.id} locale={locale} member={member} />
        ))}
      </div>
    </div>
  );
}

function MemberForm({ locale, member }: { locale: Locale; member: HouseholdMember }) {
  const t = translations[locale];
  const updateMemberMutation = useUpdateHouseholdMember();
  const [displayName, setDisplayName] = useState(member.displayName);
  const [role, setRole] = useState(member.role);
  const [currency, setCurrency] = useState(member.currency);
  const [badgeColor, setBadgeColor] = useState(member.badgeColor ?? fallbackMemberColor(member));
  const [isActive, setIsActive] = useState(member.isActive);
  const [notes, setNotes] = useState(member.notes ?? "");

  useEffect(() => {
    setDisplayName(member.displayName);
    setRole(member.role);
    setCurrency(member.currency);
    setBadgeColor(member.badgeColor ?? fallbackMemberColor(member));
    setIsActive(member.isActive);
    setNotes(member.notes ?? "");
  }, [member]);

  const save = () => {
    updateMemberMutation.mutate({
      memberId: member.id,
      body: {
        displayName,
        role,
        currency,
        badgeColor,
        isActive,
        notes: notes.trim() || null,
      },
    });
  };

  return (
    <Surface className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="h-10 w-10 shrink-0 rounded-full border border-white/15"
            style={{ backgroundColor: badgeColor }}
          />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-[var(--text-primary)]">{displayName}</p>
            <p className="truncate text-xs text-[var(--text-muted)]">{role}</p>
          </div>
        </div>
        <Button disabled={updateMemberMutation.isPending} onClick={save} size="sm" variant="primary">
          {updateMemberMutation.isPending ? t.saving : t.save}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label={t.member} onChange={(event) => setDisplayName(event.currentTarget.value)} value={displayName} />
        <TextField label={t.role} onChange={(event) => setRole(event.currentTarget.value)} value={role} />
        <TextField
          label={t.currency}
          maxLength={3}
          onChange={(event) => setCurrency(event.currentTarget.value.toUpperCase())}
          value={currency}
        />
        <label className="grid gap-2 text-sm text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--text-primary)]">{t.badgeColor}</span>
          <div className="flex min-h-11 items-center gap-2 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-2">
            <input
              aria-label={t.badgeColor}
              className="h-8 w-10 rounded border-0 bg-transparent p-0"
              onChange={(event) => setBadgeColor(event.currentTarget.value)}
              type="color"
              value={badgeColor}
            />
            <input
              className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[var(--text-primary)] outline-none"
              onChange={(event) => setBadgeColor(event.currentTarget.value)}
              value={badgeColor}
            />
          </div>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {colorPresets.map((color) => (
          <button
            aria-label={`${t.badgeColor} ${color}`}
            className={cn(
              "h-8 w-8 rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
              badgeColor.toLowerCase() === color ? "border-white" : "border-white/15",
            )}
            key={color}
            onClick={() => setBadgeColor(color)}
            style={{ backgroundColor: color }}
            type="button"
          />
        ))}
      </div>

      <label className="flex items-center gap-3 text-sm font-semibold text-[var(--text-primary)]">
        <input
          checked={isActive}
          className="h-4 w-4 accent-[var(--accent)]"
          onChange={(event) => setIsActive(event.currentTarget.checked)}
          type="checkbox"
        />
        {t.active}
      </label>

      <label className="grid gap-2 text-sm text-[var(--text-secondary)]">
        <span className="font-semibold text-[var(--text-primary)]">{t.notes}</span>
        <textarea
          className="min-h-24 resize-y rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
          onChange={(event) => setNotes(event.currentTarget.value)}
          value={notes}
        />
      </label>
    </Surface>
  );
}

function fallbackMemberColor(member: HouseholdMember) {
  const role = member.role.toLowerCase();
  return role.includes("partner") || role.includes("spouse")
    ? "#f472b6"
    : "#60a5fa";
}
