// ─── Enums ────────────────────────────────────────────────────────────────────

export type UserRole = "ADMIN" | "DESIGNER" | "CLIENT";
export type ProjectStatus = "DRAFT" | "IN_PROGRESS" | "REVIEW" | "APPROVED" | "DELIVERED" | "ARCHIVED";
export type ProjectPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type VersionStatus = "DRAFT" | "INTERNAL_REVIEW" | "CLIENT_REVIEW" | "APPROVED" | "RELEASED";
export type FeedbackCategory = "DESIGN" | "UX" | "CONTENT" | "DEVELOPMENT" | "BUSINESS";
export type FeedbackStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "WONT_FIX";
export type ActivityType =
  | "PROJECT_CREATED" | "PROJECT_UPDATED" | "PROJECT_ARCHIVED" | "PROJECT_DELETED"
  | "VERSION_CREATED" | "VERSION_UPDATED" | "VERSION_APPROVED" | "VERSION_RELEASED"
  | "FEEDBACK_ADDED" | "FEEDBACK_RESOLVED" | "FILE_UPLOADED" | "FILE_DELETED"
  | "CLIENT_INVITED" | "MEMBER_ADDED" | "STATUS_CHANGED" | "COMMENT_ADDED";

// ─── Entities ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  company: string | null;
  avatar: string | null;
  phone: string | null;
  website: string | null;
  notes: string | null;
  userId: string | null;
  createdAt: string;
  updatedAt: string;
  projectCount?: number;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  brief: string | null;
  goals: string | null;
  requirements: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  coverImage: string | null;
  tags: string[];
  startDate: string | null;
  endDate: string | null;
  deliveryDate: string | null;
  ownerId: string;
  clientId: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  owner?: User;
  client?: Client;
  members?: ProjectMember[];
  versionCount?: number;
  latestVersion?: ProjectVersion | null;
  openFeedbackCount?: number;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: UserRole;
  joinedAt: string;
  user?: User;
}

export interface ProjectVersion {
  id: string;
  projectId: string;
  versionNumber: string;
  versionName: string | null;
  status: VersionStatus;
  coverImage: string | null;
  figmaUrl: string | null;
  liveUrl: string | null;
  changelog: string | null;
  designerNotes: string | null;
  releaseDate: string | null;
  approvedAt: string | null;
  approvedById: string | null;
  createdAt: string;
  updatedAt: string;
  project?: Project;
  feedback?: Feedback[];
  attachments?: Attachment[];
  feedbackCount?: number;
}

export interface VersionHistory {
  id: string;
  versionId: string;
  snapshot: Record<string, unknown>;
  changedFields: string[];
  changedById: string;
  createdAt: string;
  changedBy?: User;
}

export interface Feedback {
  id: string;
  versionId: string;
  authorId: string;
  content: string;
  category: FeedbackCategory;
  status: FeedbackStatus;
  xPos: number | null;
  yPos: number | null;
  resolvedAt: string | null;
  resolvedById: string | null;
  createdAt: string;
  updatedAt: string;
  author?: User;
  comments?: Comment[];
  commentCount?: number;
}

export interface Comment {
  id: string;
  feedbackId: string;
  authorId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author?: User;
}

export interface Attachment {
  id: string;
  projectId: string | null;
  versionId: string | null;
  name: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  storageKey: string;
  publicUrl: string | null;
  uploadedById: string;
  createdAt: string;
  uploadedBy?: User;
}

export interface Activity {
  id: string;
  projectId: string | null;
  versionId: string | null;
  userId: string;
  type: ActivityType;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user?: User;
  project?: Pick<Project, "id" | "name" | "slug"> | null;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
}

// ─── API Responses ─────────────────────────────────────────────────────────────

export interface ActionResult<T = void> {
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ─── Dashboard ─────────────────────────────────────────────────────────────────

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalVersions: number;
  pendingFeedback: number;
  approvalRate: number;
  avgVersionsPerProject: number;
}
