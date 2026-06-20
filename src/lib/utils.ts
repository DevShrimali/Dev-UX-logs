import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow, format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, pattern = "MMM d, yyyy") {
  return format(new Date(date), pattern);
}

export function formatRelativeDate(date: string | Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function generateVersionNumber(existing: string[]): string {
  if (!existing.length) return "1.0.0";
  const latest = existing.sort((a, b) => {
    const [amaj, amin, apatch] = a.split(".").map(Number);
    const [bmaj, bmin, bpatch] = b.split(".").map(Number);
    return amaj !== bmaj ? bmaj - amaj : amin !== bmin ? bmin - amin : bpatch - apatch;
  })[0];
  const [maj, min, patch] = latest.split(".").map(Number);
  return `${maj}.${min}.${patch + 1}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function truncate(str: string, length: number): string {
  return str.length > length ? `${str.slice(0, length)}…` : str;
}

export const statusColors = {
  DRAFT: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  IN_PROGRESS: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  REVIEW: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  APPROVED: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  DELIVERED: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  ARCHIVED: "bg-neutral-100 text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400",
  INTERNAL_REVIEW: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
  CLIENT_REVIEW: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  RELEASED: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
} as const;

export const priorityColors = {
  LOW: "text-neutral-500",
  MEDIUM: "text-blue-500",
  HIGH: "text-amber-500",
  URGENT: "text-red-500",
} as const;
