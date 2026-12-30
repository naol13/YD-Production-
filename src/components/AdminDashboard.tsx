"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  LogOut,
  CalendarCheck,
  FolderKanban,
  MessageSquareWarning,
  Images,
  Briefcase,
  Settings,
  LayoutDashboard,
  Search,
  Plus,
  Copy,
  Check,
  RefreshCw,
  ShieldOff,
  ShieldCheck,
  Upload,
  UploadCloud,
  Link2,
  Trash2,
  Eye,
  Download,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Calendar,
  AlertTriangle,
  Film,
  Image as ImageIcon,
  X,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Languages,
  Bell,
  Tag,
  Banknote,
} from "lucide-react";
import {
  BOOKING_STATUSES,
  PROJECT_STATUSES,
  REVISION_DECISIONS,
  type AdminBookingRecord,
  type AdminDashboardSummary,
  type BookingStatus,
  type CmsDataStore,
  type CmsPortfolioCategory,
  type DeliverableRecord,
  type DeliveryGalleryRecord,
  type ProjectInternalStatus,
  type ProjectRecord,
  type RevisionDecision,
  type RevisionRequestRecord,
} from "@/lib/admin-types";
import { useTheme } from "@/components/ThemeProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { getAdminTranslations } from "@/lib/admin-i18n";
import { BrandMark } from "@/components/BrandMark";
import { AdminPricingManager } from "@/components/AdminPricingManager";

interface AdminDashboardProps {
  adminEmail: string;
  initialSummary: AdminDashboardSummary;
  initialBookings: AdminBookingRecord[];
  initialProjects: ProjectRecord[];
  initialGalleries: DeliveryGalleryRecord[];
  initialDeliverables: DeliverableRecord[];
  initialRevisions: RevisionRequestRecord[];
  initialCms: CmsDataStore;
}

type TabKey =
  | "overview"
  | "bookings"
  | "projects"
  | "revisions"
  | "portfolio"
  | "services"
  | "pricing"
  | "settings";

function slugifyCategoryId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-xs text-[#09090b] placeholder:text-zinc-400 transition-colors focus:border-[#ff4d00] focus:outline-none dark:border-white/12 dark:bg-[#0b0c10] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#ff4d00]";

const selectCls =
  "rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-[#09090b] transition-colors focus:border-[#ff4d00] focus:outline-none dark:border-white/12 dark:bg-[#0b0c10] dark:text-white dark:focus:border-[#ff4d00]";

const cardCls =
  "rounded-2xl border border-zinc-200/90 bg-white dark:border-white/10 dark:bg-[#111216]";

const subCardCls =
  "rounded-xl border border-zinc-200/80 bg-[#f8f8fa] dark:border-white/8 dark:bg-[#0b0c10]";

export function AdminDashboard({
  adminEmail,
  initialSummary,
  initialBookings,
  initialProjects,
  initialGalleries,
  initialDeliverables,
  initialRevisions,
  initialCms,
}: AdminDashboardProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const at = getAdminTranslations(lang);

  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [summary, setSummary] = useState(initialSummary);
  const [bookings, setBookings] = useState(initialBookings);
  const [projects, setProjects] = useState(initialProjects);
  const [galleries, setGalleries] = useState(initialGalleries);
  const [deliverables, setDeliverables] = useState(initialDeliverables);
  const [revisions, setRevisions] = useState(initialRevisions);
  const [cms, setCms] = useState<CmsDataStore>(initialCms);

  const [toast, setToast] = useState<string | null>(null);
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>("ALL");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    initialBookings[0]?.id || null
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    initialProjects[0]?.id || null
  );
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // External link form state for selected gallery
  const [extFileName, setExtFileName] = useState("");
  const [extUrl, setExtUrl] = useState("");
  const [extMediaType, setExtMediaType] = useState<"image" | "video" | "other">(
    "image"
  );
  const [uploading, setUploading] = useState(false);

  // Custom portfolio categories state
  const [newCatLabelEn, setNewCatLabelEn] = useState("");
  const [newCatLabelAm, setNewCatLabelAm] = useState("");
  const [catSaving, setCatSaving] = useState(false);

  // Portfolio categories list (never exposes "all" as assignable option for items)
  const allPortfolioCategories = useMemo<CmsPortfolioCategory[]>(() => {
    const list = cms.portfolioCategories || [];
    return list.some((c) => c.id === "all")
      ? list
      : [{ id: "all", label: "All Work", labelAm: "ሁሉም" }, ...list];
  }, [cms.portfolioCategories]);

  const assignableCategories = useMemo<CmsPortfolioCategory[]>(
    () => allPortfolioCategories.filter((c) => c.id !== "all"),
    [allPortfolioCategories]
  );

  // CMS new portfolio item state (drag & drop upload + optional URL)
  const [newPortTitle, setNewPortTitle] = useState("");
  const [newPortCategory, setNewPortCategory] = useState(
    initialCms.portfolioCategories?.find((c) => c.id !== "all")?.id || "weddings"
  );
  const [newPortUrl, setNewPortUrl] = useState("");
  const [newPortFile, setNewPortFile] = useState<File | null>(null);
  const [newPortPreviewUrl, setNewPortPreviewUrl] = useState<string | null>(null);
  const [newPortMediaType, setNewPortMediaType] = useState<"image" | "video">("image");
  const [isDraggingPort, setIsDraggingPort] = useState(false);
  const [portUploading, setPortUploading] = useState(false);
  const [portError, setPortError] = useState<string | null>(null);
  const [showPortUrlInput, setShowPortUrlInput] = useState(false);
  const portFileInputRef = useRef<HTMLInputElement | null>(null);

  // CMS new service quick state
  const [newServiceTitle, setNewServiceTitle] = useState("");
  const [newServiceCategory, setNewServiceCategory] = useState("Photography");

  // Optional delivery expiry date draft
  const [expiryDraft, setExpiryDraft] = useState<string>("");

  // In-app confirmation modal state (replaces window.confirm)
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void | Promise<void>;
  } | null>(null);

  // Keep selected newPortCategory valid if categories change
  useEffect(() => {
    if (
      assignableCategories.length > 0 &&
      !assignableCategories.some((c) => c.id === newPortCategory)
    ) {
      setNewPortCategory(assignableCategories[0].id);
    }
  }, [assignableCategories, newPortCategory]);

  const openConfirm = (
    title: string,
    message: string,
    confirmLabel: string,
    onConfirm: () => void | Promise<void>,
    danger = true
  ) => {
    setConfirmState({ title, message, confirmLabel, onConfirm, danger });
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const refreshOverview = async (notify = false) => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const json = await res.json();
      if (json?.ok) {
        setSummary(json.summary);
        setBookings(json.bookings);
        setProjects(json.projects);
        setGalleries(json.galleries);
        setDeliverables(json.deliverables);
        setRevisions(json.revisions);
        setCms(json.cms);
        if (notify) {
          showToast(at.toasts.refreshed);
        }
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const getCategoryDisplay = (cat?: CmsPortfolioCategory, fallbackId?: string) => {
    if (cat) {
      return lang === "am" ? cat.labelAm?.trim() || cat.label : cat.label;
    }
    const found = allPortfolioCategories.find((c) => c.id === fallbackId);
    if (found) {
      return lang === "am" ? found.labelAm?.trim() || found.label : found.label;
    }
    return fallbackId || "";
  };

  const normalizedQuery = globalSearch.trim().toLowerCase();

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (bookingStatusFilter !== "ALL" && b.status !== bookingStatusFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        b.reference_number.toLowerCase().includes(normalizedQuery) ||
        b.customer_name.toLowerCase().includes(normalizedQuery) ||
        b.phone_number.toLowerCase().includes(normalizedQuery) ||
        b.event_date.includes(normalizedQuery) ||
        b.event_type.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [bookings, normalizedQuery, bookingStatusFilter]);

  const filteredProjects = useMemo(() => {
    if (!normalizedQuery) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(normalizedQuery) ||
        p.booking_reference.toLowerCase().includes(normalizedQuery) ||
        p.customer_name.toLowerCase().includes(normalizedQuery) ||
        p.event_location.toLowerCase().includes(normalizedQuery)
    );
  }, [projects, normalizedQuery]);

  const filteredPortfolio = useMemo(() => {
    if (!normalizedQuery) return cms.portfolio;
    return cms.portfolio.filter(
      (item) =>
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.categoryId.toLowerCase().includes(normalizedQuery) ||
        item.categoryLabel.toLowerCase().includes(normalizedQuery)
    );
  }, [cms.portfolio, normalizedQuery]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === selectedBookingId) || null,
    [bookings, selectedBookingId]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const selectedGallery = useMemo(
    () =>
      selectedProject
        ? galleries.find((g) => g.project_id === selectedProject.id) || null
        : null,
    [galleries, selectedProject]
  );

  const selectedDeliverables = useMemo(
    () =>
      selectedGallery
        ? deliverables.filter((d) => d.gallery_id === selectedGallery.id)
        : [],
    [deliverables, selectedGallery]
  );

  const pendingRevisionsCount = useMemo(
    () => revisions.filter((r) => r.decision === "PENDING").length,
    [revisions]
  );

  const publishedPortfolioCount = useMemo(
    () => cms.portfolio.filter((p) => p.published).length,
    [cms.portfolio]
  );

  const handleBookingUpdate = async (
    id: string,
    updates: { status?: BookingStatus; internal_notes?: string | null }
  ) => {
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (json?.ok) {
      await refreshOverview();
      showToast(at.toasts.bookingSaved);
    } else {
      showToast(json?.error || at.toasts.cmsFailed);
    }
  };

  const handleCreateProject = async (bookingId: string) => {
    const res = await fetch("/api/admin/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId }),
    });
    const json = await res.json();
    if (json?.ok && json.project) {
      await refreshOverview();
      setSelectedProjectId(json.project.id);
      setActiveTab("projects");
      showToast(at.toasts.projectCreated);
    } else {
      showToast(json?.error || at.toasts.cmsFailed);
    }
  };

  const handleProjectUpdate = async (
    projectId: string,
    updates: {
      internal_status?: ProjectInternalStatus;
      delivery_notes?: string | null;
    }
  ) => {
    const res = await fetch(`/api/admin/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (json?.ok) {
      await refreshOverview();
      showToast(at.toasts.projectSaved);
    }
  };

  const handleCreateGallery = async (projectId: string) => {
    const res = await fetch(`/api/admin/projects/${projectId}/gallery`, {
      method: "POST",
    });
    const json = await res.json();
    if (json?.ok) {
      await refreshOverview();
      showToast(at.toasts.galleryCreated);
    }
  };

  const executeGalleryAction = async (
    galleryId: string,
    action: {
      regenerate?: boolean;
      is_active?: boolean;
      mark_delivered?: boolean;
      expires_at?: string | null;
    }
  ) => {
    const res = await fetch(`/api/admin/galleries/${galleryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action),
    });
    const json = await res.json();
    if (json?.ok) {
      await refreshOverview();
      showToast(at.toasts.galleryUpdated);
    } else {
      showToast(json?.error || at.toasts.cmsFailed);
    }
  };

  const handleGalleryAction = (
    galleryId: string,
    action: {
      regenerate?: boolean;
      is_active?: boolean;
      mark_delivered?: boolean;
      expires_at?: string | null;
    }
  ) => {
    if (action.regenerate) {
      openConfirm(
        at.projects.regenTitle,
        at.projects.regenMsg,
        at.projects.regenerateLink,
        () => executeGalleryAction(galleryId, action),
        false
      );
      return;
    }
    if (action.is_active === false) {
      openConfirm(
        at.projects.revokeTitle,
        at.projects.revokeMsg,
        at.projects.revokeLink,
        () => executeGalleryAction(galleryId, action)
      );
      return;
    }
    void executeGalleryAction(galleryId, action);
  };

  const handleCopyDeliveryLink = async (token: string) => {
    const url = `${window.location.origin}/delivery/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedToken(token);
      showToast(at.toasts.linkCopied);
      setTimeout(() => setCopiedToken(null), 2500);
    } catch {
      showToast(url);
    }
  };

  const handleFileUpload = async (
    galleryId: string,
    files: FileList | null,
    opts?: { replaceDeliverableId?: string; revisionId?: string }
  ) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      let failed = 0;
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("allow_preview", "true");
        fd.append("allow_download", "true");
        if (opts?.replaceDeliverableId) {
          fd.append("replace_deliverable_id", opts.replaceDeliverableId);
        }
        if (opts?.revisionId) {
          fd.append("revision_id", opts.revisionId);
        }
        const res = await fetch(
          `/api/admin/galleries/${galleryId}/deliverables`,
          {
            method: "POST",
            body: fd,
          }
        );
        if (!res.ok) {
          failed += 1;
        }
      }
      await refreshOverview();
      if (failed > 0) {
        showToast(at.toasts.cmsFailed);
      } else {
        showToast(at.toasts.fileUploaded);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleReorderDeliverable = async (
    galleryId: string,
    index: number,
    direction: "up" | "down"
  ) => {
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= selectedDeliverables.length) return;
    const reordered = [...selectedDeliverables];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swapIndex, 0, moved);

    const res = await fetch(
      `/api/admin/galleries/${galleryId}/deliverables/reorder`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reordered.map((d) => d.id) }),
      }
    );
    if (res.ok) {
      await refreshOverview();
      showToast(at.toasts.fileReordered);
    }
  };

  const handleAddExternalLink = async (e: FormEvent, galleryId: string) => {
    e.preventDefault();
    if (!extFileName.trim() || !extUrl.trim()) return;
    const res = await fetch(`/api/admin/galleries/${galleryId}/deliverables`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        file_name: extFileName,
        external_url: extUrl,
        media_type: extMediaType,
      }),
    });
    const json = await res.json();
    if (json?.ok) {
      setExtFileName("");
      setExtUrl("");
      await refreshOverview();
      showToast(at.toasts.linkAdded);
    } else {
      showToast(json?.error || at.toasts.cmsFailed);
    }
  };

  const handleToggleDeliverablePerm = async (
    deliverable: DeliverableRecord,
    field: "allow_preview" | "allow_download"
  ) => {
    const res = await fetch(`/api/admin/deliverables/${deliverable.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !deliverable[field] }),
    });
    if (res.ok) {
      await refreshOverview();
      showToast(at.toasts.fileUpdated);
    }
  };

  const handleDeleteDeliverable = (deliverable: DeliverableRecord) => {
    openConfirm(
      at.projects.deleteFileTitle,
      at.projects.deleteFileMsg,
      at.delete,
      async () => {
        const res = await fetch(`/api/admin/deliverables/${deliverable.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          await refreshOverview();
          showToast(at.toasts.fileRemoved);
        } else {
          showToast(at.toasts.cmsFailed);
        }
      }
    );
  };

  const handleRevisionDecision = async (
    revisionId: string,
    decision: RevisionDecision,
    admin_notes?: string | null,
    response_details?: string | null
  ) => {
    const res = await fetch(`/api/admin/revisions/${revisionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, admin_notes, response_details }),
    });
    const json = await res.json();
    if (json?.ok) {
      await refreshOverview();
      showToast(at.toasts.revisionSaved);
    }
  };

  const handleSaveCms = async (
    nextCms: CmsDataStore,
    successMsg?: string
  ): Promise<boolean> => {
    const res = await fetch("/api/admin/cms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cms: nextCms }),
    });
    const json = await res.json();
    if (json?.ok) {
      setCms(json.cms);
      showToast(successMsg || at.toasts.cmsSaved);
      return true;
    } else {
      showToast(json?.error || at.toasts.cmsFailed);
      return false;
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    const labelEn = newCatLabelEn.trim();
    if (!labelEn) return;
    const labelAm = newCatLabelAm.trim();
    const id = slugifyCategoryId(labelEn);
    if (!id) return;

    if (allPortfolioCategories.some((c) => c.id === id)) {
      showToast(at.toasts.categoryExists);
      return;
    }

    setCatSaving(true);
    try {
      const nextCategories: CmsPortfolioCategory[] = [
        ...allPortfolioCategories,
        {
          id,
          label: labelEn,
          ...(labelAm ? { labelAm } : {}),
        },
      ];
      const ok = await handleSaveCms(
        { ...cms, portfolioCategories: nextCategories },
        at.toasts.categoryAdded
      );
      if (ok) {
        setNewCatLabelEn("");
        setNewCatLabelAm("");
        setNewPortCategory(id);
      }
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = (cat: CmsPortfolioCategory) => {
    if (cat.id === "all") return;
    openConfirm(
      at.portfolio.deleteCategoryTitle,
      `${at.portfolio.deleteCategoryMsg} (${cat.label})`,
      at.delete,
      async () => {
        const nextCategories = allPortfolioCategories.filter(
          (c) => c.id !== cat.id
        );
        await handleSaveCms({ ...cms, portfolioCategories: nextCategories });
      }
    );
  };

  useEffect(() => {
    return () => {
      if (newPortPreviewUrl) {
        URL.revokeObjectURL(newPortPreviewUrl);
      }
    };
  }, [newPortPreviewUrl]);

  const clearPortfolioFile = () => {
    if (newPortPreviewUrl) {
      URL.revokeObjectURL(newPortPreviewUrl);
    }
    setNewPortFile(null);
    setNewPortPreviewUrl(null);
    setPortError(null);
    if (portFileInputRef.current) {
      portFileInputRef.current.value = "";
    }
  };

  const selectPortfolioFile = (file: File | null | undefined) => {
    if (!file) return;
    setPortError(null);

    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
    const isImage =
      file.type.startsWith("image/") && file.type !== "image/svg+xml"
        ? true
        : [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext);
    const isVideo = file.type.startsWith("video/")
      ? true
      : [".mp4", ".webm", ".mov", ".m4v"].includes(ext);

    if (!isImage && !isVideo) {
      setPortError(at.portfolio.errUnsupported);
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setPortError(at.portfolio.errTooLarge);
      return;
    }

    if (newPortPreviewUrl) {
      URL.revokeObjectURL(newPortPreviewUrl);
    }

    const detectedType: "image" | "video" = isVideo ? "video" : "image";
    setNewPortFile(file);
    setNewPortMediaType(detectedType);
    setNewPortPreviewUrl(URL.createObjectURL(file));
    setNewPortUrl("");
    setShowPortUrlInput(false);

    if (
      detectedType === "video" &&
      assignableCategories.some((c) => c.id === "videos")
    ) {
      setNewPortCategory((prev) => (prev === "weddings" ? "videos" : prev));
    }

    if (!newPortTitle.trim()) {
      const baseName = file.name.replace(/\.[^.]+$/, "");
      const friendly = baseName
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (friendly) {
        setNewPortTitle(friendly.replace(/\b\w/g, (ch) => ch.toUpperCase()));
      }
    }
  };

  const handlePortfolioDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingPort(false);
    const file = e.dataTransfer.files?.[0];
    selectPortfolioFile(file);
  };

  const handleAddPortfolioItem = async () => {
    setPortError(null);
    const title = newPortTitle.trim();
    if (!title) {
      setPortError(at.portfolio.errTitleRequired);
      return;
    }

    let mediaUrl = newPortUrl.trim();
    let mediaType: "image" | "video" =
      newPortCategory === "videos" ? "video" : "image";

    if (newPortFile) {
      setPortUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", newPortFile);
        const uploadRes = await fetch("/api/admin/portfolio/upload", {
          method: "POST",
          body: formData,
        });
        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok || !uploadJson?.ok) {
          setPortError(uploadJson?.error || at.portfolio.errUploadFailed);
          setPortUploading(false);
          return;
        }
        mediaUrl = uploadJson.mediaUrl;
        mediaType = uploadJson.mediaType === "video" ? "video" : "image";
      } catch {
        setPortError(at.portfolio.errUploadFailed);
        setPortUploading(false);
        return;
      }
    } else if (!mediaUrl) {
      setPortError(at.portfolio.errFileOrUrl);
      return;
    }

    const slugBase = slugifyCategoryId(title);
    const slug = `${slugBase || "project"}-${Date.now().toString(36).slice(-4)}`;

    const catObj = assignableCategories.find((c) => c.id === newPortCategory);
    const categoryLabel = catObj?.label || newPortCategory;

    const nextCms: CmsDataStore = {
      ...cms,
      portfolio: [
        {
          slug,
          title,
          categoryId: newPortCategory,
          categoryLabel,
          summary: title,
          description: title,
          location: "Dilla, Ethiopia",
          mediaType,
          mediaUrl,
          mediaAlt: title,
          published: true,
        },
        ...cms.portfolio,
      ],
    };

    try {
      const ok = await handleSaveCms(nextCms);
      if (ok) {
        setNewPortTitle("");
        setNewPortUrl("");
        clearPortfolioFile();
      }
    } finally {
      setPortUploading(false);
    }
  };

  const mainNavItems: {
    id: TabKey;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    badgeAlert?: boolean;
  }[] = [
    { id: "overview", label: at.nav.overview, icon: LayoutDashboard },
    {
      id: "bookings",
      label: at.nav.bookings,
      icon: CalendarCheck,
      badge: bookings.length,
    },
    {
      id: "projects",
      label: at.nav.projects,
      icon: FolderKanban,
      badge: projects.length,
    },
    {
      id: "revisions",
      label: at.nav.revisions,
      icon: MessageSquareWarning,
      badge: pendingRevisionsCount,
      badgeAlert: pendingRevisionsCount > 0,
    },
    {
      id: "portfolio",
      label: at.nav.portfolio,
      icon: Images,
      badge: cms.portfolio.length,
    },
    {
      id: "services",
      label: at.nav.services,
      icon: Briefcase,
      badge: cms.services.length,
    },
    {
      id: "pricing",
      label: at.nav.pricing,
      icon: Banknote,
      badge: cms.pricing?.packages?.filter((p) => !p.archived).length,
    },
  ];

  const activeNavTitle =
    activeTab === "settings"
      ? at.nav.settings
      : mainNavItems.find((n) => n.id === activeTab)?.label || at.nav.overview;

  const navigateTo = (tab: TabKey) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  const renderSidebarContent = (compact: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand Row */}
        <div
          className={`flex items-center gap-3 px-4 py-5 ${
            compact ? "justify-center px-2" : ""
          }`}
        >
          <BrandMark size="sm" tone={theme === "dark" ? "dark" : "light"} />
          {!compact && (
            <div className="min-w-0">
              <p className="font-display truncate text-sm font-semibold text-[#09090b] dark:text-white">
                {at.brandTitle}
              </p>
              <p className="truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {at.adminWorkspace}
              </p>
            </div>
          )}
        </div>

        {/* Prominent Upload Media CTA (inspired by light reference sidebar) */}
        <div className={`px-3 pb-4 ${compact ? "flex justify-center px-2" : ""}`}>
          <button
            type="button"
            onClick={() => navigateTo("portfolio")}
            title={at.quickUpload}
            className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#ff4d00] font-semibold text-white shadow-[0_8px_20px_-6px_rgba(255,77,0,0.6)] transition-all hover:bg-[#ff621f] whitespace-nowrap shrink-0 ${
              compact ? "h-10 w-10 p-0" : "w-full px-4 py-2.5 text-xs"
            }`}
          >
            <UploadCloud className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!compact && <span>{at.quickUpload}</span>}
          </button>
        </div>

        {/* Primary Admin Navigation */}
        <nav aria-label="Admin sections" className="space-y-1 px-2.5">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                title={item.label}
                aria-current={active ? "page" : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  compact ? "justify-center px-0" : "justify-between"
                } ${
                  active
                    ? "bg-[#ff4d00] text-white shadow-[0_6px_18px_-6px_rgba(255,77,0,0.55)]"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-[#09090b] dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? "text-white"
                        : "text-zinc-500 group-hover:text-[#ff4d00] dark:text-zinc-400 dark:group-hover:text-[#ff7b3b]"
                    }`}
                    aria-hidden="true"
                  />
                  {!compact && <span className="truncate">{item.label}</span>}
                </span>

                {!compact && typeof item.badge === "number" && (
                  <span
                    className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? "bg-white/25 text-white"
                        : item.badgeAlert
                        ? "bg-[#ff4d00]/15 text-[#ff4d00] dark:bg-[#ff4d00]/25 dark:text-[#ff9c6e]"
                        : "bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}

                {compact && item.badgeAlert && !active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#ff4d00]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom-Anchored Settings & Sign Out (inspired by dark reference rail) */}
      <div className="border-t border-zinc-200/80 px-2.5 py-4 dark:border-white/10">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigateTo("settings")}
            title={at.nav.settings}
            aria-current={activeTab === "settings" ? "page" : undefined}
            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              compact ? "justify-center px-0" : ""
            } ${
              activeTab === "settings"
                ? "bg-[#ff4d00] text-white shadow-[0_6px_18px_-6px_rgba(255,77,0,0.55)]"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-[#09090b] dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
            }`}
          >
            <Settings
              className={`h-4 w-4 shrink-0 ${
                activeTab === "settings"
                  ? "text-white"
                  : "text-zinc-500 group-hover:text-[#ff4d00] dark:text-zinc-400"
              }`}
              aria-hidden="true"
            />
            {!compact && <span className="truncate">{at.nav.settings}</span>}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            title={at.signOut}
            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-zinc-600 transition-colors hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap shrink-0 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 ${
              compact ? "justify-center px-0" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!compact && <span className="truncate">{at.signOut}</span>}
          </button>
        </div>
      </div>
    </div>
  );

  const adminInitial = (adminEmail?.[0] || "A").toUpperCase();

  return (
    <div className="flex min-h-screen bg-[#f4f4f6] text-[#09090b] dark:bg-[#09090b] dark:text-white">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-zinc-200/80 bg-white transition-[width] duration-200 dark:border-white/10 dark:bg-[#111216] lg:block ${
          sidebarCollapsed ? "w-[76px]" : "w-[252px]"
        }`}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebarContent(sidebarCollapsed)}
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />
          <aside className="relative z-10 h-full w-[264px] border-r border-zinc-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#111216]">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label={at.closeMenu}
              className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-white/10 dark:bg-[#0e0f13]/90 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            {/* Left: Drawer / Collapse + Search */}
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label={at.openMenu}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-[#ff4d00] hover:text-[#09090b] dark:border-white/12 dark:bg-[#14151a] dark:text-zinc-300 dark:hover:text-white lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={
                  sidebarCollapsed ? at.expandSidebar : at.collapseSidebar
                }
                title={sidebarCollapsed ? at.expandSidebar : at.collapseSidebar}
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-[#ff4d00] hover:text-[#09090b] dark:border-white/12 dark:bg-[#14151a] dark:text-zinc-300 dark:hover:text-white lg:inline-flex"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <div className="relative min-w-0 max-w-md flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder={at.searchPlaceholder}
                  aria-label={at.searchPlaceholder}
                  className="w-full rounded-full border border-zinc-200 bg-[#f6f6f8] py-2 pl-10 pr-4 text-xs text-[#09090b] placeholder:text-zinc-500 transition-colors focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/10 dark:bg-[#17181e] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#ff4d00] dark:focus:bg-[#111216]"
                />
              </div>
            </div>

            {/* Right: Refresh, Revisions Alert, Theme, Language, Admin Pill */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => refreshOverview(true)}
                aria-label={at.refresh}
                title={at.refresh}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-[#ff4d00] hover:text-[#ff4d00] dark:border-white/12 dark:bg-[#14151a] dark:text-zinc-300 dark:hover:text-[#ff7b3b]"
              >
                <RefreshCw
                  className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => navigateTo("revisions")}
                aria-label={at.nav.revisions}
                title={at.nav.revisions}
                className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-[#ff4d00] hover:text-[#ff4d00] dark:border-white/12 dark:bg-[#14151a] dark:text-zinc-300 dark:hover:text-[#ff7b3b]"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {pendingRevisionsCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ff4d00] px-1 text-[9px] font-bold tabular-nums text-white">
                    {pendingRevisionsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? at.lightMode : at.darkMode}
                title={theme === "dark" ? at.lightMode : at.darkMode}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-[#ff4d00] hover:text-[#ff4d00] dark:border-white/12 dark:bg-[#14151a] dark:text-zinc-300 dark:hover:text-[#ff7b3b]"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "am" : "en")}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 text-xs font-semibold text-[#09090b] transition-colors hover:border-[#ff4d00] whitespace-nowrap dark:border-white/12 dark:bg-[#14151a] dark:text-white"
              >
                <Languages className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                <span>{lang === "en" ? "አማ" : "EN"}</span>
              </button>

              <div className="hidden items-center gap-2.5 rounded-full border border-zinc-200 bg-white py-1 pl-1 pr-3 dark:border-white/10 dark:bg-[#14151a] md:flex">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#ff4d00] text-xs font-bold text-white">
                  {adminInitial}
                </span>
                <span className="max-w-[160px] truncate text-xs font-medium text-zinc-700 dark:text-zinc-200">
                  {adminEmail}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Workspace Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 rounded-full border border-[#ff4d00]/40 bg-[#09090b] px-5 py-2.5 text-xs font-semibold text-white shadow-xl dark:bg-[#1a1b22]"
          >
            {toast}
          </div>
        )}

        {/* Active Section Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[#09090b] dark:text-white sm:text-3xl">
                {activeTab === "overview" ? at.overview.heading : activeNavTitle}
              </h1>
              {activeTab === "overview" && (
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {at.overview.subtitle}
                </p>
              )}
            </div>
          </div>

          {/* 1. OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Warm amber-obsidian summary hero (inspired by dark reference hero card) */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="relative overflow-hidden rounded-2xl border border-[#ff4d00]/25 bg-gradient-to-br from-[#ff4d00]/12 via-white to-white p-5 dark:border-[#ff4d00]/30 dark:from-[#ff4d00]/20 dark:via-[#14110f] dark:to-[#111216] sm:col-span-2 lg:col-span-1">
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                    {at.overview.totalBookings}
                  </p>
                  <p className="font-display mt-2 text-3xl font-bold tabular-nums text-[#09090b] dark:text-white">
                    {summary.totalBookings}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#ff4d00] dark:text-[#ff9c6e]">
                    {summary.newBookings} {at.overview.newBookings}
                  </p>
                </div>

                {[
                  {
                    label: at.overview.confirmedBookings,
                    value: summary.confirmedBookings,
                    accent: false,
                  },
                  {
                    label: at.overview.activeProjects,
                    value: summary.activeProjects,
                    accent: false,
                  },
                  {
                    label: at.overview.pendingRevisions,
                    value: summary.pendingRevisions,
                    accent: summary.pendingRevisions > 0,
                  },
                  {
                    label: at.overview.publishedPortfolio,
                    value: publishedPortfolioCount,
                    accent: false,
                  },
                ].map((stat) => (
                  <div key={stat.label} className={`${cardCls} p-5`}>
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      {stat.label}
                    </p>
                    <p
                      className={`font-display mt-2 text-3xl font-bold tabular-nums ${
                        stat.accent
                          ? "text-[#ff4d00] dark:text-[#ff7b3b]"
                          : "text-[#09090b] dark:text-white"
                      }`}
                    >
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Recent Bookings */}
                <section className={`${cardCls} p-5 sm:p-6 lg:col-span-7`}>
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-zinc-100 dark:border-white/8">
                    <h2 className="font-display text-base font-semibold text-[#09090b] dark:text-white">
                      {at.overview.recentBookings}
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateTo("bookings")}
                      className="text-xs font-semibold text-[#ff4d00] hover:underline dark:text-[#ff7b3b]"
                    >
                      {at.overview.viewAll}
                    </button>
                  </div>
                  <div className="mt-3 divide-y divide-zinc-100 dark:divide-white/8">
                    {bookings.slice(0, 6).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setSelectedBookingId(b.id);
                          navigateTo("bookings");
                        }}
                        className="flex w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.03] px-2 rounded-lg"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#09090b] dark:text-white">
                            {b.customer_name}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                            {b.reference_number} · {b.event_type} · {b.event_date}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:bg-white/10 dark:text-zinc-200">
                          {at.bookings.statuses[b.status] || b.status}
                        </span>
                      </button>
                    ))}
                    {bookings.length === 0 && (
                      <p className="py-6 text-center text-xs text-zinc-500">
                        {at.overview.noBookings}
                      </p>
                    )}
                  </div>
                </section>

                {/* Pending Revisions */}
                <section className={`${cardCls} p-5 sm:p-6 lg:col-span-5`}>
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-zinc-100 dark:border-white/8">
                    <h2 className="font-display text-base font-semibold text-[#09090b] dark:text-white">
                      {at.overview.pendingRevisionsTitle}
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateTo("revisions")}
                      className="text-xs font-semibold text-[#ff4d00] hover:underline dark:text-[#ff7b3b]"
                    >
                      {at.overview.viewAll}
                    </button>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {revisions
                      .filter((r) => r.decision === "PENDING")
                      .slice(0, 5)
                      .map((rev) => {
                        const proj = projects.find((p) => p.id === rev.project_id);
                        return (
                          <button
                            key={rev.id}
                            type="button"
                            onClick={() => navigateTo("revisions")}
                            className={`block w-full p-3.5 text-left transition-colors hover:border-[#ff4d00]/50 ${subCardCls}`}
                          >
                            <p className="text-[11px] font-semibold text-[#ff4d00] dark:text-[#ff7b3b]">
                              {proj?.title || "Project"}
                            </p>
                            <p className="mt-1 line-clamp-2 text-xs text-zinc-700 dark:text-zinc-200">
                              {rev.customer_description}
                            </p>
                          </button>
                        );
                      })}
                    {pendingRevisionsCount === 0 && (
                      <p className="py-6 text-center text-xs text-zinc-500">
                        {at.overview.noPendingRevisions}
                      </p>
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* 2. BOOKINGS */}
          {activeTab === "bookings" && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label={at.bookings.statusLabel}
                    value={bookingStatusFilter}
                    onChange={(e) => setBookingStatusFilter(e.target.value)}
                    className={`${selectCls} w-full`}
                  >
                    <option value="ALL">{at.bookings.allStatuses}</option>
                    {BOOKING_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {at.bookings.statuses[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2.5">
                  {filteredBookings.map((b) => {
                    const selected = selectedBookingId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedBookingId(b.id)}
                        className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                          selected
                            ? "border-[#ff4d00] bg-orange-50/70 dark:bg-[#ff4d00]/10"
                            : "border-zinc-200/90 bg-white hover:border-zinc-300 dark:border-white/10 dark:bg-[#111216] dark:hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold tabular-nums text-[#ff4d00] dark:text-[#ff7b3b]">
                            {b.reference_number}
                          </span>
                          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-700 dark:bg-white/10 dark:text-zinc-200">
                            {at.bookings.statuses[b.status] || b.status}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-[#09090b] dark:text-white">
                          {b.customer_name}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                          {b.event_type} · {b.event_date} · {b.phone_number}
                        </p>
                      </button>
                    );
                  })}
                  {filteredBookings.length === 0 && (
                    <p className={`${cardCls} p-8 text-center text-xs text-zinc-500`}>
                      {at.bookings.empty}
                    </p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7">
                {selectedBooking ? (
                  <div className={`${cardCls} p-6 sm:p-8`}>
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-5 dark:border-white/10">
                      <div>
                        <p className="text-xs font-semibold tabular-nums text-[#ff4d00] dark:text-[#ff7b3b]">
                          {selectedBooking.reference_number}
                        </p>
                        <h2 className="font-display mt-1 text-2xl font-semibold text-[#09090b] dark:text-white">
                          {selectedBooking.customer_name}
                        </h2>
                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          {selectedBooking.phone_number} ·{" "}
                          {selectedBooking.event_location}
                        </p>
                      </div>

                      <select
                        aria-label={at.bookings.statusLabel}
                        value={selectedBooking.status}
                        onChange={(e) =>
                          handleBookingUpdate(selectedBooking.id, {
                            status: e.target.value as BookingStatus,
                          })
                        }
                        className={selectCls}
                      >
                        {BOOKING_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {at.bookings.statuses[st]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <dl className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-zinc-500 dark:text-zinc-400">
                          {at.bookings.eventType}
                        </dt>
                        <dd className="mt-1 font-semibold text-[#09090b] dark:text-white">
                          {selectedBooking.event_type}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-zinc-500 dark:text-zinc-400">
                          {at.bookings.eventDate}
                        </dt>
                        <dd className="mt-1 font-semibold tabular-nums text-[#09090b] dark:text-white">
                          {selectedBooking.event_date}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-zinc-500 dark:text-zinc-400">
                          {at.bookings.services}
                        </dt>
                        <dd className="mt-1 font-semibold text-[#09090b] dark:text-white">
                          {selectedBooking.requested_services.join(", ")}
                        </dd>
                      </div>
                      {selectedBooking.message && (
                        <div className="sm:col-span-2">
                          <dt className="text-zinc-500 dark:text-zinc-400">
                            {at.bookings.message}
                          </dt>
                          <dd
                            className={`mt-1.5 p-3.5 text-zinc-700 dark:text-zinc-200 ${subCardCls}`}
                          >
                            {selectedBooking.message}
                          </dd>
                        </div>
                      )}
                    </dl>

                    <div className="mt-6">
                      <label
                        htmlFor="booking-internal-notes"
                        className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        {at.bookings.internalNotes}
                      </label>
                      <textarea
                        id="booking-internal-notes"
                        rows={3}
                        defaultValue={selectedBooking.internal_notes || ""}
                        key={selectedBooking.id}
                        onBlur={(e) =>
                          handleBookingUpdate(selectedBooking.id, {
                            internal_notes: e.target.value,
                          })
                        }
                        placeholder={at.bookings.internalNotesPlaceholder}
                        className={`${inputCls} mt-2`}
                      />
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-5 dark:border-white/10">
                      {selectedBooking.status === "CONFIRMED" ? (
                        <button
                          type="button"
                          onClick={() => handleCreateProject(selectedBooking.id)}
                          className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff621f]"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                          <span>{at.bookings.createProjectBtn}</span>
                        </button>
                      ) : (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {at.bookings.createProjectHint}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={`${cardCls} p-12 text-center text-xs text-zinc-500`}>
                    {at.bookings.noSelection}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. PROJECTS & PRIVATE DELIVERY */}
          {activeTab === "projects" && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-2.5 lg:col-span-4">
                {filteredProjects.map((p) => {
                  const selected = selectedProjectId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProjectId(p.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                        selected
                          ? "border-[#ff4d00] bg-orange-50/70 dark:bg-[#ff4d00]/10"
                          : "border-zinc-200/90 bg-white hover:border-zinc-300 dark:border-white/10 dark:bg-[#111216] dark:hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold tabular-nums text-[#ff4d00] dark:text-[#ff7b3b]">
                          {p.booking_reference}
                        </span>
                        <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {at.projects.statuses[p.internal_status] ||
                            p.internal_status.replaceAll("_", " ")}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-[#09090b] dark:text-white">
                        {p.title}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                        {p.event_date} · {p.event_location}
                      </p>
                    </button>
                  );
                })}
                {filteredProjects.length === 0 && (
                  <p className={`${cardCls} p-6 text-center text-xs text-zinc-500`}>
                    {at.projects.empty}
                  </p>
                )}
              </div>

              <div className="lg:col-span-8">
                {selectedProject ? (
                  <div className={`${cardCls} space-y-6 p-6 sm:p-8`}>
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-100 pb-5 dark:border-white/10">
                      <div>
                        <p className="text-xs font-semibold tabular-nums text-[#ff4d00] dark:text-[#ff7b3b]">
                          {selectedProject.booking_reference}
                        </p>
                        <h2 className="font-display mt-1 text-2xl font-semibold text-[#09090b] dark:text-white">
                          {selectedProject.title}
                        </h2>
                        <p className="mt-1 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                          {selectedProject.phone_number} ·{" "}
                          {selectedProject.event_date} ·{" "}
                          {selectedProject.event_location}
                        </p>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                          {at.projects.internalStatus}
                        </label>
                        <select
                          value={selectedProject.internal_status}
                          onChange={(e) =>
                            handleProjectUpdate(selectedProject.id, {
                              internal_status: e.target
                                .value as ProjectInternalStatus,
                            })
                          }
                          className={selectCls}
                        >
                          {PROJECT_STATUSES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {at.projects.statuses[st.value] || st.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="project-delivery-notes"
                        className="block text-xs font-semibold text-zinc-600 dark:text-zinc-300"
                      >
                        {at.projects.deliveryNotes}
                      </label>
                      <textarea
                        id="project-delivery-notes"
                        rows={2}
                        key={selectedProject.id}
                        defaultValue={selectedProject.delivery_notes || ""}
                        onBlur={(e) =>
                          handleProjectUpdate(selectedProject.id, {
                            delivery_notes: e.target.value,
                          })
                        }
                        placeholder={at.projects.deliveryNotesPlaceholder}
                        className={`${inputCls} mt-2`}
                      />
                    </div>

                    {/* Private Gallery Controls */}
                    <div className={`${subCardCls} p-5`}>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-display text-base font-semibold text-[#09090b] dark:text-white">
                          {at.projects.galleryHeading}
                        </h3>

                        {!selectedGallery && (
                          <button
                            type="button"
                            onClick={() => handleCreateGallery(selectedProject.id)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff4d00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{at.projects.createGalleryBtn}</span>
                          </button>
                        )}
                      </div>

                      {selectedGallery && (
                        <div className="mt-4 space-y-5">
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white p-3 dark:border-white/10 dark:bg-[#111216]">
                            <code className="flex-1 truncate text-xs text-[#ff4d00] dark:text-[#ff7b3b]">
                              /delivery/{selectedGallery.access_token}
                            </code>

                            <button
                              type="button"
                              onClick={() =>
                                handleCopyDeliveryLink(
                                  selectedGallery.access_token
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[11px] font-semibold text-[#09090b] hover:bg-zinc-100 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                            >
                              {copiedToken === selectedGallery.access_token ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                                  <span>{at.projects.copied}</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>{at.projects.copyLink}</span>
                                </>
                              )}
                            </button>

                            <a
                              href={`/delivery/${selectedGallery.access_token}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1.5 text-[11px] font-semibold text-zinc-700 hover:border-[#ff4d00] dark:border-white/15 dark:text-zinc-200"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>{at.projects.openPreview}</span>
                            </a>

                            <button
                              type="button"
                              onClick={() =>
                                handleGalleryAction(selectedGallery.id, {
                                  regenerate: true,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1.5 text-[11px] font-semibold text-zinc-700 hover:border-[#ff4d00] dark:border-white/15 dark:text-zinc-200"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>{at.projects.regenerateLink}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleGalleryAction(selectedGallery.id, {
                                  is_active: !selectedGallery.is_active,
                                })
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                                selectedGallery.is_active
                                  ? "bg-rose-500/12 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                                  : "bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                              }`}
                            >
                              {selectedGallery.is_active ? (
                                <>
                                  <ShieldOff className="h-3 w-3" />
                                  <span>{at.projects.revokeLink}</span>
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="h-3 w-3" />
                                  <span>{at.projects.reactivateLink}</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleGalleryAction(selectedGallery.id, {
                                  mark_delivered: true,
                                })
                              }
                              className="rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
                            >
                              {selectedGallery.delivered_at
                                ? at.projects.deliveredAt
                                : at.projects.markDelivered}
                            </button>
                          </div>

                          {/* Optional Link Expiry Date */}
                          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs dark:border-white/10 dark:bg-[#111216]">
                            <div className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                              <Calendar className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" />
                              <span className="font-semibold">
                                {at.projects.expiryLabel}:
                              </span>
                            </div>
                            <input
                              type="date"
                              value={
                                expiryDraft ||
                                (selectedGallery.expires_at
                                  ? selectedGallery.expires_at.slice(0, 10)
                                  : "")
                              }
                              onChange={(e) => setExpiryDraft(e.target.value)}
                              className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-[#09090b] focus:border-[#ff4d00] focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const targetDate =
                                  expiryDraft ||
                                  (selectedGallery.expires_at
                                    ? selectedGallery.expires_at.slice(0, 10)
                                    : "");
                                if (!targetDate) return;
                                const endOfDayIso = new Date(
                                  `${targetDate}T23:59:59.999Z`
                                ).toISOString();
                                setExpiryDraft("");
                                handleGalleryAction(selectedGallery.id, {
                                  expires_at: endOfDayIso,
                                });
                              }}
                              className="rounded-full bg-[#ff4d00] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#ff621f]"
                            >
                              {at.projects.saveExpiry}
                            </button>
                            {selectedGallery.expires_at && (
                              <button
                                type="button"
                                onClick={() => {
                                  setExpiryDraft("");
                                  handleGalleryAction(selectedGallery.id, {
                                    expires_at: null,
                                  });
                                }}
                                className="rounded-full border border-zinc-200 px-3 py-1 text-[11px] font-semibold text-zinc-600 hover:border-rose-400 hover:text-rose-600 dark:border-white/15 dark:text-zinc-300"
                              >
                                {at.projects.clearExpiry}
                              </button>
                            )}
                            <span className="ml-auto text-[11px] tabular-nums text-zinc-500">
                              {selectedGallery.expires_at
                                ? new Date(
                                    selectedGallery.expires_at
                                  ).toLocaleDateString()
                                : at.projects.noExpiry}
                            </span>
                          </div>

                          {/* Upload OR External Link */}
                          <div className="grid gap-4 md:grid-cols-2">
                            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-white p-5 text-center transition-colors hover:border-[#ff4d00] dark:border-white/15 dark:bg-[#111216]">
                              <Upload className="h-5 w-5 text-[#ff4d00] dark:text-[#ff7b3b]" />
                              <span className="mt-2 text-xs font-semibold text-[#09090b] dark:text-white">
                                {uploading
                                  ? at.projects.uploading
                                  : at.projects.uploadHeading}
                              </span>
                              <input
                                type="file"
                                multiple
                                disabled={uploading}
                                onChange={(e) =>
                                  handleFileUpload(
                                    selectedGallery.id,
                                    e.target.files
                                  )
                                }
                                className="hidden"
                              />
                            </label>

                            <form
                              onSubmit={(e) =>
                                handleAddExternalLink(e, selectedGallery.id)
                              }
                              className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-[#111216]"
                            >
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#09090b] dark:text-white">
                                <Link2 className="h-3.5 w-3.5 text-[#ff4d00] dark:text-[#ff7b3b]" />
                                <span>{at.projects.externalHeading}</span>
                              </div>
                              <input
                                type="text"
                                value={extFileName}
                                onChange={(e) => setExtFileName(e.target.value)}
                                placeholder={at.projects.fileNamePlaceholder}
                                className={inputCls}
                              />
                              <div className="flex gap-2">
                                <input
                                  type="url"
                                  value={extUrl}
                                  onChange={(e) => setExtUrl(e.target.value)}
                                  placeholder={at.projects.externalUrlPlaceholder}
                                  className={inputCls}
                                />
                                <select
                                  value={extMediaType}
                                  onChange={(e) =>
                                    setExtMediaType(
                                      e.target.value as
                                        | "image"
                                        | "video"
                                        | "other"
                                    )
                                  }
                                  className={selectCls}
                                >
                                  <option value="image">
                                    {at.projects.mediaPhoto}
                                  </option>
                                  <option value="video">
                                    {at.projects.mediaVideo}
                                  </option>
                                  <option value="other">
                                    {at.projects.mediaOther}
                                  </option>
                                </select>
                              </div>
                              <button
                                type="submit"
                                className="w-full rounded-full bg-[#ff4d00] py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
                              >
                                {at.projects.addLinkBtn}
                              </button>
                            </form>
                          </div>

                          {/* Deliverables List */}
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                              {at.projects.deliverablesHeading} (
                              {selectedDeliverables.length})
                            </p>
                            {selectedDeliverables.map((d, idx) => (
                              <div
                                key={d.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-xs dark:border-white/10 dark:bg-[#111216]"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-semibold text-[#09090b] dark:text-white">
                                    {d.file_name}{" "}
                                    <span className="ml-1 text-[10px] font-medium tabular-nums text-zinc-500">
                                      v{d.version}
                                    </span>
                                  </p>
                                  <p className="text-[11px] text-zinc-500">
                                    {d.media_type} · {d.storage_mode}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() =>
                                      handleReorderDeliverable(
                                        selectedGallery.id,
                                        idx,
                                        "up"
                                      )
                                    }
                                    aria-label={at.projects.moveUp}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 hover:border-[#ff4d00] disabled:opacity-30 dark:border-white/12 dark:text-zinc-300"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      idx === selectedDeliverables.length - 1
                                    }
                                    onClick={() =>
                                      handleReorderDeliverable(
                                        selectedGallery.id,
                                        idx,
                                        "down"
                                      )
                                    }
                                    aria-label={at.projects.moveDown}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 hover:border-[#ff4d00] disabled:opacity-30 dark:border-white/12 dark:text-zinc-300"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" />
                                  </button>

                                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:border-[#ff4d00] dark:border-white/15 dark:text-zinc-200">
                                    <Upload className="h-3 w-3 text-[#ff4d00] dark:text-[#ff7b3b]" />
                                    <span>{at.projects.newVersion}</span>
                                    <input
                                      type="file"
                                      disabled={uploading}
                                      onChange={(e) =>
                                        handleFileUpload(
                                          selectedGallery.id,
                                          e.target.files,
                                          { replaceDeliverableId: d.id }
                                        )
                                      }
                                      className="hidden"
                                    />
                                  </label>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleDeliverablePerm(
                                        d,
                                        "allow_preview"
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                      d.allow_preview
                                        ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                        : "bg-zinc-100 text-zinc-500 dark:bg-white/5"
                                    }`}
                                  >
                                    <Eye className="h-3 w-3" />
                                    <span>
                                      {d.allow_preview
                                        ? at.projects.previewOn
                                        : at.projects.previewOff}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleDeliverablePerm(
                                        d,
                                        "allow_download"
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                      d.allow_download
                                        ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                        : "bg-zinc-100 text-zinc-500 dark:bg-white/5"
                                    }`}
                                  >
                                    <Download className="h-3 w-3" />
                                    <span>
                                      {d.allow_download
                                        ? at.projects.downloadOn
                                        : at.projects.downloadOff}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteDeliverable(d)}
                                    aria-label={at.delete}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-rose-500/30 text-rose-600 hover:bg-rose-500/15 dark:text-rose-300"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                            {selectedDeliverables.length === 0 && (
                              <p className="py-3 text-xs text-zinc-500">
                                {at.projects.noDeliverables}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={`${cardCls} p-12 text-center text-xs text-zinc-500`}>
                    {at.projects.noSelection}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. REVISIONS */}
          {activeTab === "revisions" && (
            <div className="space-y-4">
              {revisions.map((rev) => {
                const proj = projects.find((p) => p.id === rev.project_id);
                return (
                  <div key={rev.id} className={`${cardCls} p-5 sm:p-6`}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold text-[#ff4d00] dark:text-[#ff7b3b]">
                          {proj?.title || "Project"} ·{" "}
                          {rev.file_name_snapshot || at.revisions.fileLabel}
                        </p>
                        <p className="mt-2 text-sm text-[#09090b] dark:text-white">
                          {rev.customer_description}
                        </p>
                        {rev.explanation && (
                          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                            {rev.explanation}
                          </p>
                        )}
                      </div>

                      <select
                        aria-label={at.revisions.decisionLabel}
                        value={rev.decision}
                        onChange={(e) =>
                          handleRevisionDecision(
                            rev.id,
                            e.target.value as RevisionDecision,
                            rev.admin_notes,
                            rev.response_details
                          )
                        }
                        className={selectCls}
                      >
                        {REVISION_DECISIONS.map((d) => (
                          <option key={d.value} value={d.value}>
                            {at.revisions.statuses[d.value] || d.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-white/10">
                      <div className="grid flex-1 gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          defaultValue={rev.response_details || ""}
                          placeholder={at.revisions.responseLabel}
                          onBlur={(e) =>
                            handleRevisionDecision(
                              rev.id,
                              rev.decision,
                              rev.admin_notes,
                              e.target.value
                            )
                          }
                          className={inputCls}
                        />
                        <input
                          type="text"
                          defaultValue={rev.admin_notes || ""}
                          placeholder={at.revisions.adminNotesLabel}
                          onBlur={(e) =>
                            handleRevisionDecision(
                              rev.id,
                              rev.decision,
                              e.target.value,
                              rev.response_details
                            )
                          }
                          className={inputCls}
                        />
                      </div>
                      {galleries.some((g) => g.id === rev.gallery_id) && (
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#ff4d00]/12 px-4 py-2 text-xs font-semibold text-[#ff4d00] hover:bg-[#ff4d00] hover:text-white dark:bg-[#ff4d00]/20 dark:text-[#ff9c6e] dark:hover:bg-[#ff4d00] dark:hover:text-white">
                          <Upload className="h-3.5 w-3.5" />
                          <span>{at.revisions.uploadRevised}</span>
                          <input
                            type="file"
                            disabled={uploading}
                            onChange={(e) =>
                              handleFileUpload(rev.gallery_id, e.target.files, {
                                replaceDeliverableId:
                                  rev.deliverable_id || undefined,
                                revisionId: rev.id,
                              })
                            }
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
              {revisions.length === 0 && (
                <div className={`${cardCls} p-12 text-center text-xs text-zinc-500`}>
                  {at.revisions.empty}
                </div>
              )}
            </div>
          )}

          {/* 5. PORTFOLIO (Categories + Drag & Drop Upload + Items) */}
          {activeTab === "portfolio" && (
            <div className="space-y-6">
              {/* Custom Categories Manager */}
              <section className={`${cardCls} p-5 sm:p-6`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display flex items-center gap-2 text-base font-semibold text-[#09090b] dark:text-white">
                      <Tag
                        className="h-4 w-4 text-[#ff4d00] dark:text-[#ff7b3b]"
                        aria-hidden="true"
                      />
                      <span>{at.portfolio.categoriesHeading}</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {at.portfolio.categoriesSubtitle}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleAddCategory}
                  className={`mt-4 grid gap-3 p-4 sm:grid-cols-12 ${subCardCls}`}
                >
                  <div className="sm:col-span-5">
                    <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                      {at.portfolio.catNameEn}
                    </label>
                    <input
                      type="text"
                      required
                      value={newCatLabelEn}
                      onChange={(e) => setNewCatLabelEn(e.target.value)}
                      placeholder={at.portfolio.catNameEnPlaceholder}
                      className={`${inputCls} mt-1`}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                      {at.portfolio.catNameAm}
                    </label>
                    <input
                      type="text"
                      value={newCatLabelAm}
                      onChange={(e) => setNewCatLabelAm(e.target.value)}
                      placeholder={at.portfolio.catNameAmPlaceholder}
                      className={`${inputCls} mt-1`}
                    />
                  </div>
                  <div className="flex items-end sm:col-span-3">
                    <button
                      type="submit"
                      disabled={catSaving || !newCatLabelEn.trim()}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#ff4d00] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff621f] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{at.portfolio.addCategoryBtn}</span>
                    </button>
                  </div>
                </form>

                <div className="mt-4 flex flex-wrap gap-2">
                  {allPortfolioCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-[#09090b] dark:border-white/12 dark:bg-[#0b0c10] dark:text-zinc-200"
                    >
                      <span>{getCategoryDisplay(cat)}</span>
                      {cat.labelAm && lang === "en" && (
                        <span className="text-[11px] text-zinc-500">
                          · {cat.labelAm}
                        </span>
                      )}
                      {cat.id === "all" ? (
                        <span className="text-[10px] font-semibold text-zinc-400">
                          {at.portfolio.allLocked}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          aria-label={`${at.delete} ${cat.label}`}
                          className="text-zinc-400 transition-colors hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* Add Portfolio Item (Drag & Drop) + Items List */}
              <section className={`${cardCls} p-5 sm:p-6`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-base font-semibold text-[#09090b] dark:text-white">
                    {at.portfolio.itemsHeading} ({cms.portfolio.length})
                  </h2>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPortUrlInput((prev) => !prev);
                        setPortError(null);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
                    >
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {showPortUrlInput
                          ? at.portfolio.hideUrlField
                          : at.portfolio.useUrlInstead}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveCms(cms)}
                      className="rounded-full border border-zinc-200 bg-zinc-50 px-4 py-1.5 text-xs font-semibold text-[#09090b] hover:border-[#ff4d00] dark:border-white/15 dark:bg-white/5 dark:text-white"
                    >
                      {at.portfolio.saveAllBtn}
                    </button>
                  </div>
                </div>

                <div className={`mt-4 space-y-4 p-4 ${subCardCls}`}>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                        {at.portfolio.titleLabel}
                      </label>
                      <input
                        type="text"
                        value={newPortTitle}
                        onChange={(e) => setNewPortTitle(e.target.value)}
                        placeholder={at.portfolio.titlePlaceholder}
                        className={`${inputCls} mt-1`}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                        {at.portfolio.categoryLabel}
                      </label>
                      <select
                        value={newPortCategory}
                        onChange={(e) => setNewPortCategory(e.target.value)}
                        className={`${selectCls} mt-1 w-full`}
                      >
                        {assignableCategories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {getCategoryDisplay(cat)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Drag & Drop Zone */}
                  <input
                    ref={portFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,.mov,.m4v"
                    onChange={(e) => selectPortfolioFile(e.target.files?.[0])}
                    className="hidden"
                  />

                  {!newPortFile ? (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => portFileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          portFileInputRef.current?.click();
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsDraggingPort(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsDraggingPort(false);
                      }}
                      onDrop={handlePortfolioDrop}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
                        isDraggingPort
                          ? "border-[#ff4d00] bg-[#ff4d00]/10"
                          : "border-zinc-300 bg-white hover:border-[#ff4d00]/60 dark:border-white/15 dark:bg-[#111216]"
                      }`}
                    >
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff4d00]/10 text-[#ff4d00] dark:text-[#ff7b3b]">
                        <UploadCloud className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="mt-3 text-xs font-semibold text-[#09090b] dark:text-white">
                        {at.portfolio.dropPrompt}{" "}
                        <span className="text-[#ff4d00] underline underline-offset-2 dark:text-[#ff7b3b]">
                          {at.portfolio.browseFiles}
                        </span>
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {at.portfolio.dropHint}
                      </p>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingPort(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDraggingPort(false);
                      }}
                      onDrop={handlePortfolioDrop}
                      className={`flex flex-wrap items-center gap-4 rounded-2xl border p-3 ${
                        isDraggingPort
                          ? "border-[#ff4d00] bg-[#ff4d00]/10"
                          : "border-zinc-200 bg-white dark:border-white/15 dark:bg-[#111216]"
                      }`}
                    >
                      <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-black dark:border-white/10">
                        {newPortMediaType === "video" && newPortPreviewUrl ? (
                          <video
                            src={newPortPreviewUrl}
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : newPortPreviewUrl ? (
                          <img
                            src={newPortPreviewUrl}
                            alt={newPortTitle || newPortFile.name}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#ff4d00] dark:text-[#ff7b3b]">
                            {newPortMediaType === "video" ? (
                              <Film className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ImageIcon
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                            {newPortMediaType === "video"
                              ? at.portfolio.video
                              : at.portfolio.photo}
                          </span>
                          <span className="tabular-nums">
                            · {(newPortFile.size / (1024 * 1024)).toFixed(2)} MB
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-semibold text-[#09090b] dark:text-white">
                          {newPortFile.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => portFileInputRef.current?.click()}
                          className="mt-1 text-[11px] text-zinc-500 underline underline-offset-2 hover:text-[#09090b] dark:hover:text-white"
                        >
                          {at.portfolio.replaceFile}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={clearPortfolioFile}
                        aria-label={at.portfolio.removeFile}
                        className="rounded-lg border border-zinc-200 p-2 text-zinc-500 hover:border-rose-400 hover:text-rose-600 dark:border-white/10 dark:text-zinc-400 dark:hover:text-rose-300"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  {showPortUrlInput && !newPortFile && (
                    <div>
                      <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                        {at.portfolio.externalUrlLabel}
                      </label>
                      <input
                        type="text"
                        value={newPortUrl}
                        onChange={(e) => setNewPortUrl(e.target.value)}
                        placeholder="/portfolio/... or https://..."
                        className={`${inputCls} mt-1`}
                      />
                    </div>
                  )}

                  {portError && (
                    <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                      {portError}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={portUploading}
                      onClick={handleAddPortfolioItem}
                      className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff621f] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {portUploading
                          ? at.portfolio.uploadingSaving
                          : newPortFile
                          ? at.portfolio.uploadAddBtn
                          : at.portfolio.addItemBtn}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Items List */}
                <div className="mt-5 divide-y divide-zinc-100 dark:divide-white/8">
                  {filteredPortfolio.map((item) => {
                    const realIdx = cms.portfolio.findIndex(
                      (p) => p.slug === item.slug
                    );
                    return (
                      <div
                        key={item.slug}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-black dark:border-white/10">
                            {item.mediaType === "video" ? (
                              <div className="flex h-full w-full items-center justify-center text-[#ff7b3b]">
                                <Film className="h-4 w-4" aria-hidden="true" />
                              </div>
                            ) : (
                              <img
                                src={item.mediaUrl}
                                alt={item.mediaAlt || item.title}
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#09090b] dark:text-white">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {getCategoryDisplay(undefined, item.categoryId)} ·{" "}
                              {item.mediaType === "video"
                                ? at.portfolio.video
                                : at.portfolio.photo}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={at.portfolio.categoryLabel}
                            value={item.categoryId}
                            onChange={(e) => {
                              const nextCatId = e.target.value;
                              const nextCat = assignableCategories.find(
                                (c) => c.id === nextCatId
                              );
                              const next = [...cms.portfolio];
                              next[realIdx] = {
                                ...item,
                                categoryId: nextCatId,
                                categoryLabel: nextCat?.label || nextCatId,
                              };
                              setCms({ ...cms, portfolio: next });
                            }}
                            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-[#09090b] focus:border-[#ff4d00] focus:outline-none dark:border-white/12 dark:bg-[#0b0c10] dark:text-zinc-200"
                          >
                            {assignableCategories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {getCategoryDisplay(cat)}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => {
                              const next = [...cms.portfolio];
                              next[realIdx] = {
                                ...item,
                                published: !item.published,
                              };
                              setCms({ ...cms, portfolio: next });
                            }}
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              item.published
                                ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                : "bg-zinc-100 text-zinc-500 dark:bg-white/10 dark:text-zinc-400"
                            }`}
                          >
                            {item.published
                              ? at.portfolio.published
                              : at.portfolio.hidden}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              openConfirm(
                                at.portfolio.deleteItemTitle,
                                at.portfolio.deleteItemMsg,
                                at.delete,
                                () => {
                                  setCms((prev) => ({
                                    ...prev,
                                    portfolio: prev.portfolio.filter(
                                      (p) => p.slug !== item.slug
                                    ),
                                  }));
                                }
                              )
                            }
                            aria-label={`${at.delete} ${item.title}`}
                            className="text-rose-500 hover:text-rose-600 dark:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {filteredPortfolio.length === 0 && (
                    <p className="py-8 text-center text-xs text-zinc-500">
                      {at.portfolio.emptyItems}
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* 6. SERVICES CMS */}
          {activeTab === "services" && (
            <section className={`${cardCls} p-5 sm:p-6`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#09090b] dark:text-white">
                    {at.services.heading}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {at.services.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveCms(cms)}
                  className="rounded-full bg-[#ff4d00] px-5 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
                >
                  {at.services.saveAllBtn}
                </button>
              </div>

              <div className={`mt-4 flex flex-wrap gap-2.5 p-4 ${subCardCls}`}>
                <input
                  type="text"
                  value={newServiceTitle}
                  onChange={(e) => setNewServiceTitle(e.target.value)}
                  placeholder={at.services.newServicePlaceholder}
                  className={`${inputCls} min-w-[200px] flex-1`}
                />
                <select
                  value={newServiceCategory}
                  onChange={(e) => setNewServiceCategory(e.target.value)}
                  className={selectCls}
                >
                  <option value="Photography">Photography</option>
                  <option value="Videography">Videography</option>
                  <option value="Event Coverage">Event Coverage</option>
                  <option value="Post-Production">Post-Production</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!newServiceTitle.trim()) return;
                    const slug = slugifyCategoryId(newServiceTitle);
                    const nextCms: CmsDataStore = {
                      ...cms,
                      services: [
                        ...cms.services,
                        {
                          id: slug || `service-${Date.now().toString(36)}`,
                          slug: slug || `service-${Date.now().toString(36)}`,
                          title: newServiceTitle.trim(),
                          category: newServiceCategory,
                          shortDescription: newServiceTitle.trim(),
                          details: newServiceTitle.trim(),
                          idealFor: [],
                          pricingNote:
                            "Contact YD Production for a tailored quote.",
                          published: true,
                        },
                      ],
                    };
                    setNewServiceTitle("");
                    handleSaveCms(nextCms);
                  }}
                  className="rounded-xl bg-[#ff4d00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
                >
                  {at.services.addServiceBtn}
                </button>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {cms.services.map((svc, idx) => (
                  <div key={svc.id} className={`${subCardCls} space-y-2.5 p-4`}>
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={svc.title}
                        onChange={(e) => {
                          const next = [...cms.services];
                          next[idx] = { ...svc, title: e.target.value };
                          setCms({ ...cms, services: next });
                        }}
                        className={`${inputCls} font-semibold`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...cms.services];
                          next[idx] = { ...svc, published: !svc.published };
                          setCms({ ...cms, services: next });
                        }}
                        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                          svc.published
                            ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                            : "bg-zinc-200 text-zinc-600 dark:bg-white/10 dark:text-zinc-400"
                        }`}
                      >
                        {svc.published
                          ? at.services.published
                          : at.services.unpublished}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openConfirm(
                            at.services.deleteTitle,
                            at.services.deleteMsg,
                            at.delete,
                            () => {
                              setCms((prev) => ({
                                ...prev,
                                services: prev.services.filter(
                                  (_, i) => i !== idx
                                ),
                              }));
                            }
                          )
                        }
                        aria-label={`${at.delete} ${svc.title}`}
                        className="shrink-0 text-rose-500 hover:text-rose-600 dark:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={svc.details}
                      placeholder={at.services.descriptionPlaceholder}
                      onChange={(e) => {
                        const next = [...cms.services];
                        next[idx] = {
                          ...svc,
                          shortDescription: e.target.value,
                          details: e.target.value,
                        };
                        setCms({ ...cms, services: next });
                      }}
                      className={inputCls}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 6B. PRICING & PACKAGES (ETB) */}
          {activeTab === "pricing" && (
            <AdminPricingManager
              initialPricing={cms.pricing}
              onPricingSaved={(nextPricing) =>
                setCms((prev) => ({ ...prev, pricing: nextPricing }))
              }
              onToast={showToast}
            />
          )}

          {/* 7. SETTINGS */}
          {activeTab === "settings" && (
            <section className={`${cardCls} p-5 sm:p-6`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#09090b] dark:text-white">
                    {at.settings.heading}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {at.settings.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveCms(cms)}
                  className="rounded-full bg-[#ff4d00] px-5 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
                >
                  {at.settings.saveAllBtn}
                </button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.aboutHeadline}
                  </label>
                  <input
                    type="text"
                    value={cms.settings.aboutHeadline}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: {
                          ...cms.settings,
                          aboutHeadline: e.target.value,
                        },
                      })
                    }
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.aboutStory}
                  </label>
                  <textarea
                    rows={3}
                    value={(cms.settings.aboutStory || []).join("\n")}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: {
                          ...cms.settings,
                          aboutStory: e.target.value.split("\n"),
                        },
                      })
                    }
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.primaryPhone}
                  </label>
                  <input
                    type="text"
                    value={cms.settings.phones[0]?.display || ""}
                    onChange={(e) => {
                      const nextPhones = [...(cms.settings.phones || [])];
                      nextPhones[0] = {
                        display: e.target.value,
                        label: nextPhones[0]?.label || "Primary",
                      };
                      setCms({
                        ...cms,
                        settings: { ...cms.settings, phones: nextPhones },
                      });
                    }}
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.secondaryPhone}
                  </label>
                  <input
                    type="text"
                    value={cms.settings.phones[1]?.display || ""}
                    onChange={(e) => {
                      const nextPhones = [...(cms.settings.phones || [])];
                      while (nextPhones.length < 2) {
                        nextPhones.push({ display: "", label: "Secondary" });
                      }
                      nextPhones[1] = {
                        display: e.target.value,
                        label: nextPhones[1]?.label || "Secondary",
                      };
                      setCms({
                        ...cms,
                        settings: { ...cms.settings, phones: nextPhones },
                      });
                    }}
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.tiktokHandle}
                  </label>
                  <input
                    type="text"
                    value={cms.settings.tiktokHandle}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: {
                          ...cms.settings,
                          tiktokHandle: e.target.value,
                        },
                      })
                    }
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.tiktokUrl}
                  </label>
                  <input
                    type="url"
                    value={cms.settings.tiktokUrl}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: { ...cms.settings, tiktokUrl: e.target.value },
                      })
                    }
                    placeholder="https://tiktok.com/@yd.productio"
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.telegramHandle}
                  </label>
                  <input
                    type="text"
                    value={cms.settings.telegramHandle}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: {
                          ...cms.settings,
                          telegramHandle: e.target.value,
                        },
                      })
                    }
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.telegramUrl}
                  </label>
                  <input
                    type="url"
                    value={cms.settings.telegramUrl}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: {
                          ...cms.settings,
                          telegramUrl: e.target.value,
                        },
                      })
                    }
                    placeholder="https://t.me/dillayd"
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.whatsappHandle}
                  </label>
                  <input
                    type="text"
                    value={cms.settings.whatsappHandle}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: {
                          ...cms.settings,
                          whatsappHandle: e.target.value,
                        },
                      })
                    }
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.whatsappUrl}
                  </label>
                  <input
                    type="url"
                    value={cms.settings.whatsappUrl}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: {
                          ...cms.settings,
                          whatsappUrl: e.target.value,
                        },
                      })
                    }
                    placeholder="https://wa.me/251916445202"
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.addressNote}
                  </label>
                  <input
                    type="text"
                    value={cms.settings.addressNote}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: {
                          ...cms.settings,
                          addressNote: e.target.value,
                        },
                      })
                    }
                    className={`${inputCls} mt-1.5`}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    {at.settings.mapUrl}
                  </label>
                  <input
                    type="url"
                    value={cms.settings.mapUrl}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: { ...cms.settings, mapUrl: e.target.value },
                      })
                    }
                    placeholder="https://maps.app.goo.gl/... or https://maps.google.com/..."
                    className={`${inputCls} mt-1.5`}
                  />
                  <p className="mt-1 text-[11px] text-zinc-500">
                    {at.settings.mapHelper}
                  </p>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Themed Dual-Mode In-App Confirmation Modal (never window.confirm) */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-6 text-[#09090b] shadow-2xl dark:border-white/15 dark:bg-[#111216] dark:text-white">
            <div className="flex items-start justify-between gap-3">
              <div
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  confirmState.danger
                    ? "bg-red-500/12 text-red-600 dark:text-red-400"
                    : "bg-[#ff4d00]/12 text-[#ff4d00] dark:text-[#ff7b3b]"
                }`}
              >
                {confirmState.danger ? (
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                aria-label={at.cancel}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-[#09090b] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <h2
              id="confirm-modal-title"
              className="font-display mt-4 text-lg font-semibold"
            >
              {confirmState.title}
            </h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
              {confirmState.message}
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
              >
                {at.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = confirmState.onConfirm;
                  setConfirmState(null);
                  await action();
                }}
                className={`rounded-full px-5 py-2 text-xs font-semibold text-white transition-colors ${
                  confirmState.danger
                    ? "bg-red-600 hover:bg-red-500"
                    : "bg-[#ff4d00] hover:bg-[#ff621f]"
                }`}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
