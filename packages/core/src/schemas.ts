import { z } from "zod";

export const localeSchema = z.enum(["es", "en"]);

export const createHouseholdInputSchema = z.object({
  householdName: z
    .string()
    .trim()
    .min(2, "Household name must be at least 2 characters")
    .max(80, "Household name must be at most 80 characters"),
  displayName: z
    .string()
    .trim()
    .min(1, "Display name is required")
    .max(80, "Display name must be at most 80 characters"),
  locale: localeSchema.default("es"),
});

export type CreateHouseholdInput = z.infer<typeof createHouseholdInputSchema>;

export const createHouseholdInviteInputSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
});

export type CreateHouseholdInviteInput = z.infer<
  typeof createHouseholdInviteInputSchema
>;

export const acceptHouseholdInviteInputSchema = z.object({
  token: z.string().trim().min(16, "Invalid invitation token").max(128),
  displayName: z
    .string()
    .trim()
    .min(1, "Display name is required")
    .max(80, "Display name must be at most 80 characters"),
  locale: localeSchema.default("es"),
});

export type AcceptHouseholdInviteInput = z.infer<
  typeof acceptHouseholdInviteInputSchema
>;

export const updateMemberLocaleInputSchema = z.object({
  locale: localeSchema,
});

export type UpdateMemberLocaleInput = z.infer<
  typeof updateMemberLocaleInputSchema
>;
