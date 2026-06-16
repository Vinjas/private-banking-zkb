import { useMemo, useState, type FormEvent } from "react";
import { BadgeCheck, Banknote, Car, CreditCard, Landmark, Plus, Scale, Shield, WalletCards, type LucideIcon } from "lucide-react";

import {
  useAddAssetValuation,
  useAddLiabilityValuation,
  useCreateAsset,
  useCreateLiability,
  useUpdateAsset,
  useUpdateLiability,
} from "../../api/mutations";
import { useAssets, useLiabilities } from "../../api/queries";
import type { Asset, HouseholdMember, Liability, MemberScope, ValuationPayload } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { MetricCard } from "../../components/ui/MetricCard";
import { Surface } from "../../components/ui/Surface";
import { TextField } from "../../components/ui/TextField";
import { translations, type Locale } from "../../i18n/translations";
import { cn } from "../../lib/cn";
import { formatDate, formatDecimal, formatMoney } from "../../lib/format";

type WealthPageProps = {
  locale: Locale;
  memberId: string | null;
  memberScope: MemberScope;
  members: HouseholdMember[];
};

type WealthKind = "asset" | "liability";

type WealthFormState = {
  name: string;
  type: string;
  value: string;
  valuationDate: string;
  valuationMethod: string;
  notes: string;
  includeInNetWorth: boolean;
};

const assetTypeOptions = [
  { value: "vehicle", labelKey: "vehicle", icon: Car },
  { value: "rental_deposit", labelKey: "rentalDeposit", icon: Shield },
  { value: "investment", labelKey: "investment", icon: Banknote },
  { value: "third_pillar", labelKey: "thirdPillar", icon: Landmark },
  { value: "other", labelKey: "otherAsset", icon: WalletCards },
] as const;

const liabilityTypeOptions = [
  { value: "credit_card", labelKey: "creditCard", icon: CreditCard },
  { value: "loan", labelKey: "loan", icon: Landmark },
  { value: "taxes", labelKey: "taxes", icon: Scale },
  { value: "other", labelKey: "otherLiability", icon: WalletCards },
] as const;

export function WealthPage({ locale, memberId, memberScope, members }: WealthPageProps) {
  const t = translations[locale];
  const ownerId = memberScope === "member" ? memberId : null;
  const assetsQuery = useAssets(ownerId);
  const liabilitiesQuery = useLiabilities(ownerId);
  const createAssetMutation = useCreateAsset();
  const createLiabilityMutation = useCreateLiability();

  const assets = assetsQuery.data ?? [];
  const liabilities = liabilitiesQuery.data ?? [];
  const assetTotal = useMemo(() => totalCurrentValue(assets), [assets]);
  const liabilityTotal = useMemo(() => totalCurrentValue(liabilities), [liabilities]);
  const activeAssetCount = assets.filter((asset) => asset.isActive).length;
  const activeLiabilityCount = liabilities.filter((liability) => liability.isActive).length;

  const [assetForm, setAssetForm] = useState<WealthFormState>(() => defaultWealthForm("vehicle"));
  const [liabilityForm, setLiabilityForm] = useState<WealthFormState>(() => defaultWealthForm("credit_card"));

  const submitAsset = (event: FormEvent) => {
    event.preventDefault();
    const value = parseFormAmount(assetForm.value);
    if (value === null || !assetForm.name.trim()) return;

    createAssetMutation.mutate(
      {
        ownerId,
        name: assetForm.name,
        assetType: assetForm.type,
        value,
        valuationDate: assetForm.valuationDate,
        valuationMethod: assetForm.valuationMethod,
        currency: "CHF",
        includeInNetWorth: assetForm.includeInNetWorth,
        notes: assetForm.notes || null,
      },
      {
        onSuccess: () => setAssetForm(defaultWealthForm(assetForm.type)),
      },
    );
  };

  const submitLiability = (event: FormEvent) => {
    event.preventDefault();
    const value = parseFormAmount(liabilityForm.value);
    if (value === null || !liabilityForm.name.trim()) return;

    createLiabilityMutation.mutate(
      {
        ownerId,
        name: liabilityForm.name,
        liabilityType: liabilityForm.type,
        value,
        valuationDate: liabilityForm.valuationDate,
        valuationMethod: liabilityForm.valuationMethod,
        currency: "CHF",
        includeInNetWorth: liabilityForm.includeInNetWorth,
        notes: liabilityForm.notes || null,
      },
      {
        onSuccess: () => setLiabilityForm(defaultWealthForm(liabilityForm.type)),
      },
    );
  };

  return (
    <div className="grid gap-4">
      <Surface className="grid gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-lg font-semibold text-[var(--text-primary)]">{t.wealth}</p>
            <p className="text-sm text-[var(--text-secondary)]">{t.wealthPageDetail}</p>
          </div>
          <span className="w-fit rounded-full bg-[var(--surface-sunken)] px-3 py-1 text-xs font-semibold text-[var(--text-muted)]">
            CHF
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard currency="CHF" label={t.totalAssets} value={formatDecimal(assetTotal)} valueTone="positive" />
          <MetricCard currency="CHF" label={t.totalLiabilities} value={formatDecimal(liabilityTotal)} valueTone="negative" />
          <MetricCard label={t.assets} value={String(activeAssetCount)} />
          <MetricCard label={t.liabilities} value={String(activeLiabilityCount)} />
        </div>
      </Surface>

      <div className="grid gap-4 xl:grid-cols-2">
        <WealthEntryForm
          form={assetForm}
          kind="asset"
          loading={createAssetMutation.isPending}
          onChange={setAssetForm}
          onSubmit={submitAsset}
          options={assetTypeOptions}
          t={t}
        />
        <WealthEntryForm
          form={liabilityForm}
          kind="liability"
          loading={createLiabilityMutation.isPending}
          onChange={setLiabilityForm}
          onSubmit={submitLiability}
          options={liabilityTypeOptions}
          t={t}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <WealthList
          emptyLabel={assetsQuery.isLoading ? t.loading : t.noAssets}
          items={assets}
          kind="asset"
          locale={locale}
          members={members}
          t={t}
        />
        <WealthList
          emptyLabel={liabilitiesQuery.isLoading ? t.loading : t.noLiabilities}
          items={liabilities}
          kind="liability"
          locale={locale}
          members={members}
          t={t}
        />
      </div>
    </div>
  );
}

function WealthEntryForm({
  form,
  kind,
  loading,
  onChange,
  onSubmit,
  options,
  t,
}: {
  form: WealthFormState;
  kind: WealthKind;
  loading: boolean;
  onChange: (form: WealthFormState) => void;
  onSubmit: (event: FormEvent) => void;
  options: ReadonlyArray<{ value: string; labelKey: string; icon: LucideIcon }>;
  t: Record<string, string>;
}) {
  const title = kind === "asset" ? t.addAsset : t.addLiability;
  const nameLabel = kind === "asset" ? t.assetName : t.liabilityName;
  const typeLabel = kind === "asset" ? t.assetType : t.liabilityType;
  const saveLabel = kind === "asset" ? t.saveAsset : t.saveLiability;

  return (
    <Surface className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
        <Plus className="text-[var(--text-muted)]" size={18} />
      </div>
      <form className="grid gap-3" onSubmit={onSubmit}>
        <div className="grid gap-3 md:grid-cols-2">
          <TextField
            label={nameLabel}
            onChange={(event) => onChange({ ...form, name: event.currentTarget.value })}
            placeholder={typeFallbackName(form.type, t)}
            required
            value={form.name}
          />
          <label className="grid gap-2 text-sm text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">{typeLabel}</span>
            <select
              className="h-11 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--focus-ring)]"
              onChange={(event) => onChange({ ...form, type: event.currentTarget.value })}
              value={form.type}
            >
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {t[option.labelKey]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <TextField
            inputMode="decimal"
            label={t.latestValue}
            min="0"
            onChange={(event) => onChange({ ...form, value: event.currentTarget.value })}
            required
            type="number"
            value={form.value}
          />
          <TextField
            label={t.valuationDate}
            onChange={(event) => onChange({ ...form, valuationDate: event.currentTarget.value })}
            required
            type="date"
            value={form.valuationDate}
          />
          <TextField
            label={t.valuationMethod}
            onChange={(event) => onChange({ ...form, valuationMethod: event.currentTarget.value })}
            value={form.valuationMethod}
          />
        </div>
        <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <TextField
            label={t.notes}
            onChange={(event) => onChange({ ...form, notes: event.currentTarget.value })}
            value={form.notes}
          />
          <label className="flex min-h-11 items-center gap-2 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-sunken)] px-3 text-sm font-semibold text-[var(--text-secondary)]">
            <input
              checked={form.includeInNetWorth}
              className="h-4 w-4 accent-[var(--accent)]"
              onChange={(event) => onChange({ ...form, includeInNetWorth: event.currentTarget.checked })}
              type="checkbox"
            />
            {t.includeInNetWorth}
          </label>
        </div>
        <div className="flex justify-end">
          <Button disabled={loading} type="submit" variant="primary">
            {loading ? t.saving : saveLabel}
          </Button>
        </div>
      </form>
    </Surface>
  );
}

function WealthList({
  emptyLabel,
  items,
  kind,
  locale,
  members,
  t,
}: {
  emptyLabel: string;
  items: Array<Asset | Liability>;
  kind: WealthKind;
  locale: Locale;
  members: HouseholdMember[];
  t: Record<string, string>;
}) {
  return (
    <Surface className="grid content-start gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {kind === "asset" ? t.assets : t.liabilities}
        </p>
        <span className="text-xs font-semibold text-[var(--text-muted)]">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--stroke-muted)] px-4 py-8 text-center text-sm text-[var(--text-muted)]">
          {emptyLabel}
        </div>
      ) : (
        <div className="grid gap-3">
          {items.map((item) => (
            <WealthItemCard item={item} key={item.id} kind={kind} locale={locale} members={members} t={t} />
          ))}
        </div>
      )}
    </Surface>
  );
}

function WealthItemCard({
  item,
  kind,
  locale,
  members,
  t,
}: {
  item: Asset | Liability;
  kind: WealthKind;
  locale: Locale;
  members: HouseholdMember[];
  t: Record<string, string>;
}) {
  const updateAssetMutation = useUpdateAsset();
  const updateLiabilityMutation = useUpdateLiability();
  const addAssetValuationMutation = useAddAssetValuation();
  const addLiabilityValuationMutation = useAddLiabilityValuation();
  const [valuation, setValuation] = useState(() => defaultValuationForm(item.latestValuation?.value));
  const type = "assetType" in item ? item.assetType : item.liabilityType;
  const isPending =
    updateAssetMutation.isPending ||
    updateLiabilityMutation.isPending ||
    addAssetValuationMutation.isPending ||
    addLiabilityValuationMutation.isPending;
  const tone = kind === "asset" ? "text-[var(--success)]" : "text-[var(--danger-soft)]";

  const submitValuation = (event: FormEvent) => {
    event.preventDefault();
    const value = parseFormAmount(valuation.value);
    if (value === null) return;

    const body: ValuationPayload = {
      value,
      valuationDate: valuation.valuationDate,
      valuationMethod: valuation.valuationMethod,
      currency: item.currency,
      notes: valuation.notes || null,
    };

    const onSuccess = () => setValuation(defaultValuationForm(value));
    if (kind === "asset") {
      addAssetValuationMutation.mutate({ id: item.id, body }, { onSuccess });
    } else {
      addLiabilityValuationMutation.mutate({ id: item.id, body }, { onSuccess });
    }
  };

  const toggleNetWorth = () => {
    const body = { includeInNetWorth: !item.includeInNetWorth };
    if (kind === "asset") {
      updateAssetMutation.mutate({ id: item.id, body });
    } else {
      updateLiabilityMutation.mutate({ id: item.id, body });
    }
  };

  return (
    <section className="grid gap-3 rounded-lg border border-[var(--stroke-subtle)] bg-[var(--surface-muted)] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--surface-sunken)] text-[var(--text-secondary)]">
              {typeIcon(type, kind)}
            </span>
            <p className="truncate font-semibold text-[var(--text-primary)]">{item.name}</p>
            <span className="rounded-full bg-[var(--surface-sunken)] px-2 py-0.5 text-xs font-semibold text-[var(--text-muted)]">
              {typeLabel(type, t)}
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {memberName(item.ownerId, members, t)} -{" "}
            {item.includeInNetWorth ? t.includeInNetWorth : t.excludedFromNetWorth}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className={cn("font-display text-xl font-semibold", tone)}>
            {item.latestValuation ? formatMoney(item.latestValuation.value, item.currency, locale) : t.noValuation}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {item.latestValuation ? formatDate(item.latestValuation.valuationDate, locale) : t.valuationDate}
          </p>
        </div>
      </div>

      {item.notes ? <p className="text-sm text-[var(--text-secondary)]">{item.notes}</p> : null}

      <form className="grid gap-3 lg:grid-cols-[1fr_150px_130px_auto] lg:items-end" onSubmit={submitValuation}>
        <TextField
          inputMode="decimal"
          label={t.newValuation}
          min="0"
          onChange={(event) => setValuation({ ...valuation, value: event.currentTarget.value })}
          required
          type="number"
          value={valuation.value}
        />
        <TextField
          label={t.valuationDate}
          onChange={(event) => setValuation({ ...valuation, valuationDate: event.currentTarget.value })}
          required
          type="date"
          value={valuation.valuationDate}
        />
        <TextField
          label={t.valuationMethod}
          onChange={(event) => setValuation({ ...valuation, valuationMethod: event.currentTarget.value })}
          value={valuation.valuationMethod}
        />
        <Button disabled={isPending} size="sm" type="submit">
          {isPending ? t.saving : t.save}
        </Button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--stroke-subtle)] pt-3">
        <button
          className={cn(
            "inline-flex min-h-8 items-center gap-2 rounded-full px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
            item.includeInNetWorth
              ? "bg-[color-mix(in_srgb,var(--success)_16%,var(--surface-sunken))] text-[var(--success)]"
              : "bg-[var(--surface-sunken)] text-[var(--text-muted)] hover:text-[var(--text-primary)]",
          )}
          disabled={isPending}
          onClick={toggleNetWorth}
          type="button"
        >
          <BadgeCheck size={14} />
          {item.includeInNetWorth ? t.includeInNetWorth : t.excludedFromNetWorth}
        </button>
        <span className="text-xs text-[var(--text-muted)]">
          {item.latestValuation?.valuationMethod ?? t.valuationMethod}
        </span>
      </div>
    </section>
  );
}

function totalCurrentValue(items: Array<Asset | Liability>) {
  return items.reduce((sum, item) => {
    if (!item.isActive || !item.includeInNetWorth) return sum;
    return sum + (item.latestValuation?.value ?? 0);
  }, 0);
}

function defaultWealthForm(type: string): WealthFormState {
  return {
    name: "",
    type,
    value: "",
    valuationDate: currentDateKey(),
    valuationMethod: "manual",
    notes: "",
    includeInNetWorth: true,
  };
}

function defaultValuationForm(value: number | null | undefined) {
  return {
    value: value ? String(value) : "",
    valuationDate: currentDateKey(),
    valuationMethod: "manual",
    notes: "",
  };
}

function parseFormAmount(value: string) {
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function currentDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function memberName(ownerId: string | null, members: HouseholdMember[], t: Record<string, string>) {
  return members.find((member) => member.id === ownerId)?.displayName ?? t.household;
}

function typeLabel(type: string, t: Record<string, string>) {
  const option = [...assetTypeOptions, ...liabilityTypeOptions].find((item) => item.value === type);
  return option ? t[option.labelKey] : type.replace(/_/g, " ");
}

function typeFallbackName(type: string, t: Record<string, string>) {
  return typeLabel(type, t);
}

function typeIcon(type: string, kind: WealthKind) {
  const option = kind === "asset"
    ? assetTypeOptions.find((item) => item.value === type)
    : liabilityTypeOptions.find((item) => item.value === type);
  const Icon = option?.icon ?? WalletCards;
  return <Icon size={16} />;
}
