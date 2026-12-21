import { z } from "zod";

const memberValidation = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must contain at least 2 characters")
      .max(100, "Full name is too long"),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Invalid email address")
      .max(254, "Email is too long"),

    grade: z.enum(["9", "10", "11", "12"]),

    participatedBefore: z.boolean(),
  })
  .strict();

export const teamRegistrationValidation = z
  .object({
    teamName: z
      .string()
      .trim()
      .min(2, "Team name must contain at least 2 characters")
      .max(50, "Team name is too long"),

    teamPassword: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Password cannot exceed 72 bytes",
      ),

    members: z
      .array(memberValidation)
      .min(2, "A team must have at least 2 members")
      .max(5, "A team cannot have more than 5 members"),
  })
  .strict()
  .superRefine((data, ctx) => {
    const emails = data.members.map((member) => member.email);

    if (new Set(emails).size !== emails.length) {
      ctx.addIssue({
        code: "custom",
        message: "Each member must have a unique email address",
        path: ["members"],
      });
    }
  });
