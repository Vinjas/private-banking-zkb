import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "./http";
import { queryKeys } from "./queries";
import type {
  Asset,
  AssetPayload,
  AssetUpdatePayload,
  ExpectedIncomeSetup,
  ExpectedIncomeSetupPayload,
  HouseholdMember,
  ImportSummary,
  Liability,
  LiabilityPayload,
  LiabilityUpdatePayload,
  ManualSpecialPayment,
  ManualSpecialPaymentPayload,
  SecondPillarSetup,
  SecondPillarSetupPayload,
  ThirdPillarContribution,
  ThirdPillarContributionPayload,
  ThirdPillarSetup,
  ThirdPillarSetupPayload,
  Valuation,
  ValuationPayload,
} from "./types";

export function useImportZkbStatement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.set("file", file);
      return apiRequest<ImportSummary>("/imports/bank/zkb", {
        method: "POST",
        body: formData,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.householdMembers }),
      ]);
    },
  });
}

export function useUpdateTransactionCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ transactionId, categoryId }: { transactionId: string; categoryId: string | null }) =>
      apiRequest(`/transactions/${transactionId}`, {
        method: "PATCH",
        body: { categoryId },
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (transactionId: string) =>
      apiRequest(`/transactions/${transactionId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
    },
  });
}

export function useUpdateHouseholdMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      memberId,
      body,
    }: {
      memberId: string;
      body: Partial<Pick<HouseholdMember, "displayName" | "role" | "currency" | "isActive" | "badgeColor" | "notes">>;
    }) =>
      apiRequest<HouseholdMember>(`/household-members/${memberId}`, {
        method: "PATCH",
        body,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.householdMembers }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
    },
  });
}

export function useSaveExpectedIncomeSetup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: ExpectedIncomeSetupPayload) =>
      apiRequest<ExpectedIncomeSetup>("/income/expected", {
        method: "PUT",
        body,
      }),
    onSuccess: async (_setup, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.expectedIncomeSetup(variables.ownerId ?? null),
        }),
        queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useCreateManualSpecialPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: ManualSpecialPaymentPayload) =>
      apiRequest<ManualSpecialPayment>("/income/special-payments", {
        method: "POST",
        body,
      }),
    onSuccess: async (_payment, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.manualSpecialPayments(variables.ownerId ?? null),
        }),
        queryClient.invalidateQueries({ queryKey: ["analytics"] }),
      ]);
    },
  });
}

export function useUpdateManualSpecialPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ManualSpecialPaymentPayload }) =>
      apiRequest<ManualSpecialPayment>(`/income/special-payments/${id}`, {
        method: "PATCH",
        body,
      }),
    onSuccess: async (_payment, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.manualSpecialPayments(variables.body.ownerId ?? null),
        }),
        queryClient.invalidateQueries({ queryKey: ["analytics"] }),
      ]);
    },
  });
}

export function useDeleteManualSpecialPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ownerId }: { id: string; ownerId: string | null }) =>
      apiRequest<{ deleted: boolean }>(`/income/special-payments/${id}`, {
        method: "DELETE",
      }).then((response) => ({ ...response, ownerId })),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.manualSpecialPayments(result.ownerId ?? null),
        }),
        queryClient.invalidateQueries({ queryKey: ["analytics"] }),
      ]);
    },
  });
}

export function useSaveSecondPillarSetup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: SecondPillarSetupPayload) =>
      apiRequest<SecondPillarSetup>("/pension/second-pillar", {
        method: "PUT",
        body,
      }),
    onSuccess: async (_setup, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.secondPillarSetup(variables.ownerId ?? null),
        }),
        queryClient.invalidateQueries({ queryKey: ["pension"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useSaveThirdPillarSetup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: ThirdPillarSetupPayload) =>
      apiRequest<ThirdPillarSetup>("/pension/third-pillar", {
        method: "PUT",
        body,
      }),
    onSuccess: async (_setup, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.thirdPillarSetup(variables.ownerId ?? null),
        }),
        queryClient.invalidateQueries({ queryKey: ["pension"] }),
        queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useCreateThirdPillarContribution() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: ThirdPillarContributionPayload) =>
      apiRequest<ThirdPillarContribution>("/pension/third-pillar/contributions", {
        method: "POST",
        body,
      }),
    onSuccess: async (_contribution, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.thirdPillarContributions(variables.ownerId ?? null),
        }),
        queryClient.invalidateQueries({ queryKey: ["pension"] }),
        queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useDeleteThirdPillarContribution() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ownerId }: { id: string; ownerId: string | null }) =>
      apiRequest<{ id: string; deleted: boolean }>(`/pension/third-pillar/contributions/${id}`, {
        method: "DELETE",
      }).then((response) => ({ ...response, ownerId })),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.thirdPillarContributions(result.ownerId ?? null),
        }),
        queryClient.invalidateQueries({ queryKey: ["pension"] }),
        queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useCreateAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: AssetPayload) =>
      apiRequest<Asset>("/assets", {
        method: "POST",
        body,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["assets"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useUpdateAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: AssetUpdatePayload }) =>
      apiRequest<Asset>(`/assets/${id}`, {
        method: "PATCH",
        body,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["assets"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useAddAssetValuation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ValuationPayload }) =>
      apiRequest<Valuation & { assetId: string }>(`/assets/${id}/valuations`, {
        method: "POST",
        body,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["assets"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useCreateLiability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: LiabilityPayload) =>
      apiRequest<Liability>("/liabilities", {
        method: "POST",
        body,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["liabilities"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useUpdateLiability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: LiabilityUpdatePayload }) =>
      apiRequest<Liability>(`/liabilities/${id}`, {
        method: "PATCH",
        body,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["liabilities"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}

export function useAddLiabilityValuation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ValuationPayload }) =>
      apiRequest<Valuation & { liabilityId: string }>(`/liabilities/${id}/valuations`, {
        method: "POST",
        body,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["liabilities"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] }),
      ]);
    },
  });
}
