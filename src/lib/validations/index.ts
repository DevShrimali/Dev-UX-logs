import { z } from "zod";

// ─── Auth ──────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

// ─── Project ───────────────────────────────────────────────────────────────────

export const createProjectSchema = z.object({
  name: z.string().min(2, "Name is required").max(100),
  description: z.string().max(500).optional(),
  brief: z.string().optional(),
  goals: z.string().optional(),
  requirements: z.string().optional(),
  status: z.enum(["DRAFT", "IN_PROGRESS", "REVIEW", "APPROVED", "DELIVERED", "ARCHIVED"]).default("DRAFT"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  clientId: z.string().optional(),
  tags: z.array(z.string()).default([]),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  deliveryDate: z.string().optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

// ─── Version ───────────────────────────────────────────────────────────────────

export const createVersionSchema = z.object({
  versionName: z.string().max(100).optional(),
  figmaUrl: z.string().url("Invalid Figma URL").optional().or(z.literal("")),
  liveUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  changelog: z.string().optional(),
  designerNotes: z.string().optional(),
  status: z.enum(["DRAFT", "INTERNAL_REVIEW", "CLIENT_REVIEW", "APPROVED", "RELEASED"]).default("DRAFT"),
  releaseDate: z.string().optional(),
  coverImage: z.string().optional(),
});

export const updateVersionSchema = createVersionSchema.partial();

// ─── Client ────────────────────────────────────────────────────────────────────

export const createClientSchema = z.object({
  name: z.string().min(2, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  company: z.string().max(100).optional(),
  phone: z.string().optional(),
  website: z.string().url("Invalid URL").optional().or(z.literal("")),
  notes: z.string().optional(),
});

export const updateClientSchema = createClientSchema.partial();

// ─── Feedback ──────────────────────────────────────────────────────────────────

export const createFeedbackSchema = z.object({
  content: z.string().min(1, "Feedback content is required").max(2000),
  category: z.enum(["DESIGN", "UX", "CONTENT", "DEVELOPMENT", "BUSINESS"]).default("DESIGN"),
  section: z.string().max(100).optional(),
  xPos: z.number().optional(),
  yPos: z.number().optional(),
});

export const updateFeedbackSchema = z.object({
  content: z.string().min(1).max(2000).optional(),
  category: z.enum(["DESIGN", "UX", "CONTENT", "DEVELOPMENT", "BUSINESS"]).optional(),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "WONT_FIX"]).optional(),
});

// ─── Comment ───────────────────────────────────────────────────────────────────

export const createCommentSchema = z.object({
  content: z.string().min(1, "Comment is required").max(1000),
});

// ─── Types ─────────────────────────────────────────────────────────────────────

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type CreateVersionInput = z.infer<typeof createVersionSchema>;
export type UpdateVersionInput = z.infer<typeof updateVersionSchema>;
export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>;
export type UpdateFeedbackInput = z.infer<typeof updateFeedbackSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
