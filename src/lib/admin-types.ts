export type BookingStatus =
  | "NEW"
  | "REVIEWING"
  | "CONTACTED"
  | "CONFIRMED"
  | "CANCELLED"
  | "ARCHIVED";

export const BOOKING_STATUSES: BookingStatus[] = [
  "NEW",
  "REVIEWING",
  "CONTACTED",
  "CONFIRMED",
  "CANCELLED",
  "ARCHIVED",
];

export type ProjectInternalStatus =
  | "BOOKING_CONFIRMED"
  | "EVENT_COMPLETED"
  | "EDITING_IN_PROGRESS"
  | "READY_FOR_DELIVERY"
  | "DELIVERED"
  | "REVISION_REQUESTED"
  | "REVISION_IN_PROGRESS"
  | "COMPLETED"
  | "ARCHIVED";

export const PROJECT_STATUSES: { value: ProjectInternalStatus; label: string }[] = [
  { value: "BOOKING_CONFIRMED", label: "Booking Confirmed" },
  { value: "EVENT_COMPLETED", label: "Event Completed" },
  { value: "EDITING_IN_PROGRESS", label: "Editing In Progress" },
  { value: "READY_FOR_DELIVERY", label: "Ready For Delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "REVISION_REQUESTED", label: "Revision Requested" },
  { value: "REVISION_IN_PROGRESS", label: "Revision In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "ARCHIVED", label: "Archived" },
];

export type RevisionDecision =
  | "PENDING"
  | "ACCEPTED"
  | "DECLINED"
  | "CLARIFICATION_REQUESTED";

export const REVISION_DECISIONS: { value: RevisionDecision; label: string }[] = [
  { value: "PENDING", label: "Pending Review" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "DECLINED", label: "Declined" },
  { value: "CLARIFICATION_REQUESTED", label: "Clarification Requested" },
];

export interface AdminBookingRecord {
  id: string;
  reference_number: string;
  customer_name: string;
  phone_number: string;
  event_type: string;
  requested_services: string[];
  event_date: string;
  event_location: string;
  message: string | null;
  status: BookingStatus;
  internal_notes: string | null;
  client_request_id: string | null;
  created_at: string;
}

export interface ProjectRecord {
  id: string;
  booking_id: string;
  booking_reference: string;
  title: string;
  customer_name: string;
  phone_number: string;
  event_type: string;
  event_date: string;
  event_location: string;
  internal_status: ProjectInternalStatus;
  delivery_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryGalleryRecord {
  id: string;
  project_id: string;
  access_token: string;
  is_active: boolean;
  expires_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliverableRecord {
  id: string;
  gallery_id: string;
  project_id: string;
  file_name: string;
  mime_type: string;
  media_type: "image" | "video" | "other";
  storage_mode: "local" | "external" | "supabase";
  storage_path: string | null;
  external_url: string | null;
  file_size_bytes: number | null;
  allow_preview: boolean;
  allow_download: boolean;
  version: number;
  sort_order: number;
  revision_id?: string | null;
  replaced_from_id?: string | null;
  created_at: string;
}

export interface RevisionRequestRecord {
  id: string;
  project_id: string;
  gallery_id: string;
  deliverable_id: string | null;
  file_name_snapshot: string | null;
  customer_description: string;
  explanation: string | null;
  decision: RevisionDecision;
  admin_notes: string | null;
  response_details: string | null;
  created_at: string;
  updated_at: string;
}

export interface CmsServiceItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  shortDescription: string;
  details: string;
  idealFor: string[];
  pricingNote: string;
  published: boolean;
}

export interface CmsPortfolioItem {
  slug: string;
  title: string;
  categoryId: string;
  categoryLabel: string;
  summary: string;
  description: string;
  location: string;
  mediaType: "image" | "video";
  mediaUrl: string;
  mediaAlt: string;
  published: boolean;
}

export interface CmsSiteSettings {
  aboutHeadline: string;
  aboutStory: string[];
  phones: { display: string; label: string }[];
  tiktokHandle: string;
  tiktokUrl: string;
  telegramHandle: string;
  telegramUrl: string;
  whatsappHandle: string;
  whatsappUrl: string;
  addressNote: string;
  mapUrl: string;
}

export interface CmsPortfolioCategory {
  id: string;
  label: string;
  labelAm?: string;
  description?: string;
}

export type PricingPriceType = "FIXED" | "STARTING_FROM" | "RANGE" | "QUOTE";

export type PricingPackageTier = "BASIC" | "STANDARD" | "PREMIUM";

export type PricingAvailability = "AVAILABLE" | "UNAVAILABLE";

export interface PricingCategory {
  id: string;
  name: string;
  nameAm?: string;
  description: string;
  descriptionAm?: string;
  linkedServiceId?: string;
  sortOrder: number;
  published: boolean;
  archived?: boolean;
}

export interface PricingFeatureItem {
  id: string;
  text: string;
  textAm?: string;
  sortOrder: number;
}

export interface PricingPackage {
  id: string;
  categoryId: string;
  tierLevel: PricingPackageTier;
  name: string;
  nameAm?: string;
  shortDescription: string;
  shortDescriptionAm?: string;
  priceType: PricingPriceType;
  amount: number | null;
  amountMax: number | null;
  currency: "ETB";
  isMostPopular: boolean;
  availability: PricingAvailability;
  coverageHours: string;
  crewSize: string;
  editedPhotos: string;
  videoDuration: string;
  outputFormats: string;
  deliveryTimeframe: string;
  features: PricingFeatureItem[];
  exclusions: string;
  exclusionsAm?: string;
  ctaLabel: string;
  ctaLabelAm?: string;
  sortOrder: number;
  published: boolean;
  archived?: boolean;
}

export interface PricingAddon {
  id: string;
  categoryId: string | null;
  name: string;
  nameAm?: string;
  description: string;
  descriptionAm?: string;
  priceType: "FIXED" | "STARTING_FROM" | "QUOTE";
  amount: number | null;
  currency: "ETB";
  availability: PricingAvailability;
  sortOrder: number;
  published: boolean;
  archived?: boolean;
}

export interface PricingFaq {
  id: string;
  question: string;
  questionAm?: string;
  answer: string;
  answerAm?: string;
  sortOrder: number;
  published: boolean;
}

export interface PricingSettings {
  introTitle: string;
  introTitleAm?: string;
  introSubtitle: string;
  introSubtitleAm?: string;
  currency: "ETB";
  disclaimerEnabled: boolean;
  disclaimerText: string;
  disclaimerTextAm?: string;
  showEffectiveDate: boolean;
  effectiveDate: string;
  quotationValidityNote: string;
  generalTerms: string;
}

export interface PricingChangeLogEntry {
  id: string;
  userEmail: string;
  action: string;
  affectedItem: string;
  summary: string;
  timestamp: string;
}

export interface PricingStore {
  categories: PricingCategory[];
  packages: PricingPackage[];
  addons: PricingAddon[];
  faqs: PricingFaq[];
  settings: PricingSettings;
  activityLog: PricingChangeLogEntry[];
}

export interface CmsDataStore {
  services: CmsServiceItem[];
  portfolioCategories: CmsPortfolioCategory[];
  portfolio: CmsPortfolioItem[];
  settings: CmsSiteSettings;
  pricing?: PricingStore;
}

export interface AdminDashboardSummary {
  totalBookings: number;
  newBookings: number;
  confirmedBookings: number;
  activeProjects: number;
  pendingRevisions: number;
  completedProjects: number;
}
