"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  LogOut,
  CalendarCheck,
  FolderKanban,
  MessageSquareWarning,
  FileEdit,
  LayoutDashboard,
  Search,
  Plus,
  Copy,
  Check,
  RefreshCw,
  ShieldOff,
  ShieldCheck,
  Upload,
  Link2,
  Trash2,
  Eye,
  Download,
  ExternalLink,
} from "lucide-react";
import {
  BOOKING_STATUSES,
  PROJECT_STATUSES,
  REVISION_DECISIONS,
  type AdminBookingRecord,
  type AdminDashboardSummary,
  type BookingStatus,
  type CmsDataStore,
  type DeliverableRecord,
  type DeliveryGalleryRecord,
  type ProjectInternalStatus,
  type ProjectRecord,
  type RevisionDecision,
  type RevisionRequestRecord,
} from "@/lib/admin-types";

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

type TabKey = "overview" | "bookings" | "projects" | "revisions" | "content";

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
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [summary, setSummary] = useState(initialSummary);
  const [bookings, setBookings] = useState(initialBookings);
  const [projects, setProjects] = useState(initialProjects);
  const [galleries, setGalleries] = useState(initialGalleries);
  const [deliverables, setDeliverables] = useState(initialDeliverables);
  const [revisions, setRevisions] = useState(initialRevisions);
  const [cms, setCms] = useState(initialCms);

  const [toast, setToast] = useState<string | null>(null);
  const [bookingSearch, setBookingSearch] = useState("");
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
  const [extMediaType, setExtMediaType] = useState<"image" | "video" | "other">("image");
  const [uploading, setUploading] = useState(false);

  // CMS new portfolio item quick state
  const [newPortTitle, setNewPortTitle] = useState("");
  const [newPortCategory, setNewPortCategory] = useState("weddings");
  const [newPortUrl, setNewPortUrl] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const refreshOverview = async () => {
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
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== "ALL" && b.status !== bookingStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.reference_number.toLowerCase().includes(q) ||
        b.customer_name.toLowerCase().includes(q) ||
        b.phone_number.toLowerCase().includes(q) ||
        b.event_date.includes(q) ||
        b.event_type.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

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
      showToast("Booking updated.");
    } else {
      showToast(json?.error || "Failed to update booking.");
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
      showToast(`Project ready: ${json.project.title}`);
    } else {
      showToast(json?.error || "Could not create project.");
    }
  };

  const handleProjectUpdate = async (
    projectId: string,
    updates: { internal_status?: ProjectInternalStatus; delivery_notes?: string | null }
  ) => {
    const res = await fetch(`/api/admin/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    const json = await res.json();
    if (json?.ok) {
      await refreshOverview();
      showToast("Project updated.");
    }
  };

  const handleCreateGallery = async (projectId: string) => {
    const res = await fetch(`/api/admin/projects/${projectId}/gallery`, {
      method: "POST",
    });
    const json = await res.json();
    if (json?.ok) {
      await refreshOverview();
      showToast("Private delivery gallery created.");
    }
  };

  const handleGalleryAction = async (
    galleryId: string,
    action: { regenerate?: boolean; is_active?: boolean; mark_delivered?: boolean }
  ) => {
    if (
      action.regenerate &&
      !window.confirm(
        "Regenerate private link? The previous link will immediately stop working."
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/galleries/${galleryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action),
    });
    const json = await res.json();
    if (json?.ok) {
      await refreshOverview();
      showToast("Gallery delivery settings updated.");
    }
  };

  const handleCopyDeliveryLink = async (token: string) => {
    const url = `${window.location.origin}/delivery/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedToken(token);
      setTimeout(() => setCopiedToken(null), 2500);
    } catch {
      showToast(url);
    }
  };

  const handleFileUpload = async (galleryId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("allow_preview", "true");
        fd.append("allow_download", "true");
        await fetch(`/api/admin/galleries/${galleryId}/deliverables`, {
          method: "POST",
          body: fd,
        });
      }
      await refreshOverview();
      showToast(`Uploaded ${files.length} deliverable(s).`);
    } finally {
      setUploading(false);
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
      showToast("External deliverable link added.");
    } else {
      showToast(json?.error || "Failed to add link.");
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
    }
  };

  const handleDeleteDeliverable = async (deliverable: DeliverableRecord) => {
    if (
      !window.confirm(
        `Delete deliverable "${deliverable.file_name}"? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/deliverables/${deliverable.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await refreshOverview();
      showToast("Deliverable deleted.");
    }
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
      showToast(`Revision updated to ${decision}.`);
    }
  };

  const handleSaveCms = async (nextCms: CmsDataStore) => {
    const res = await fetch("/api/admin/cms", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cms: nextCms }),
    });
    const json = await res.json();
    if (json?.ok) {
      setCms(json.cms);
      showToast("Website content saved.");
    } else {
      showToast(json?.error || "Failed to save content.");
    }
  };

  const tabs: { id: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "bookings", label: `Bookings (${bookings.length})`, icon: CalendarCheck },
    { id: "projects", label: `Projects & Delivery (${projects.length})`, icon: FolderKanban },
    {
      id: "revisions",
      label: `Revisions (${revisions.filter((r) => r.decision === "PENDING").length})`,
      icon: MessageSquareWarning,
    },
    { id: "content", label: "Website Content", icon: FileEdit },
  ];

  return (
    <div className="min-h-screen bg-[#050507] text-white">
      {/* Admin Top Bar */}
      <div className="border-b border-white/10 bg-[#0b0c10]">
        <div className="yd-container flex flex-wrap items-center justify-between gap-4 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ff7b3b]">
              YD Creative Hub &bull; Admin
            </p>
            <h1 className="font-display text-xl font-semibold text-white">
              Studio Management Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-zinc-300 sm:inline-block">
              {adminEmail}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-[#ff4d00] hover:bg-[#ff4d00]/15"
            >
              <LogOut className="h-3.5 w-3.5 text-[#ff7b3b]" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="yd-container flex gap-2 overflow-x-auto pb-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#ff4d00] text-white"
                    : "border border-white/10 bg-[#050507] text-zinc-400 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-full border border-[#ff4d00]/40 bg-[#0b0c10] px-5 py-2.5 text-xs font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}

      <div className="yd-container py-8">
        {/* 1. OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: "Total Bookings", value: summary.totalBookings },
                { label: "New Inquiries", value: summary.newBookings, accent: true },
                { label: "Active Projects", value: summary.activeProjects },
                {
                  label: "Pending Revisions",
                  value: summary.pendingRevisions,
                  accent: summary.pendingRevisions > 0,
                },
                { label: "Completed / Archived", value: summary.completedProjects },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-[#0b0c10] p-5"
                >
                  <p className="text-xs font-medium text-zinc-400">{stat.label}</p>
                  <p
                    className={`font-display mt-2 text-3xl font-bold ${
                      stat.accent ? "text-[#ff7b3b]" : "text-white"
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#0b0c10] p-6">
                <h2 className="font-display text-lg font-semibold">Recent Booking Requests</h2>
                <div className="mt-4 space-y-2.5">
                  {bookings.slice(0, 5).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelectedBookingId(b.id);
                        setActiveTab("bookings");
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#050507] px-4 py-3 text-left text-xs hover:border-[#ff4d00]/50"
                    >
                      <div>
                        <span className="font-semibold text-white">
                          {b.customer_name}
                        </span>
                        <span className="ml-2 text-zinc-400">
                          {b.reference_number}
                        </span>
                      </div>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#ff7b3b]">
                        {b.status}
                      </span>
                    </button>
                  ))}
                  {bookings.length === 0 && (
                    <p className="text-xs text-zinc-500">No booking requests yet.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0b0c10] p-6">
                <h2 className="font-display text-lg font-semibold">Active Projects</h2>
                <div className="mt-4 space-y-2.5">
                  {projects.slice(0, 5).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedProjectId(p.id);
                        setActiveTab("projects");
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#050507] px-4 py-3 text-left text-xs hover:border-[#ff4d00]/50"
                    >
                      <div>
                        <span className="font-semibold text-white">{p.title}</span>
                        <span className="ml-2 text-zinc-400">{p.event_date}</span>
                      </div>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                        {p.internal_status.replaceAll("_", " ")}
                      </span>
                    </button>
                  ))}
                  {projects.length === 0 && (
                    <p className="text-xs text-zinc-500">
                      Confirm a booking request to create your first project.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. BOOKING MANAGEMENT (AD-05 to AD-09) */}
        {activeTab === "bookings" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search ref, name, phone, date..."
                    className="w-full rounded-xl border border-white/15 bg-[#0b0c10] py-2 pl-9 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#ff4d00] focus:outline-none"
                  />
                </div>
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="rounded-xl border border-white/15 bg-[#0b0c10] px-3 py-2 text-xs text-white focus:border-[#ff4d00] focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  {BOOKING_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5">
                {filteredBookings.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBookingId(b.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                      selectedBookingId === b.id
                        ? "border-[#ff4d00] bg-[#12141c]"
                        : "border-white/10 bg-[#0b0c10] hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#ff7b3b]">
                        {b.reference_number}
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                        {b.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-white">
                      {b.customer_name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {b.event_type} &bull; {b.event_date} &bull; {b.phone_number}
                    </p>
                  </button>
                ))}
                {filteredBookings.length === 0 && (
                  <p className="rounded-2xl border border-white/10 bg-[#0b0c10] p-6 text-center text-xs text-zinc-500">
                    No matching booking requests.
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              {selectedBooking ? (
                <div className="rounded-3xl border border-white/10 bg-[#0b0c10] p-6 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#ff7b3b]">
                        {selectedBooking.reference_number}
                      </p>
                      <h2 className="font-display mt-1 text-2xl font-semibold text-white">
                        {selectedBooking.customer_name}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-400">
                        {selectedBooking.phone_number} &bull; {selectedBooking.event_location}
                      </p>
                    </div>

                    <select
                      aria-label="Booking status"
                      value={selectedBooking.status}
                      onChange={(e) =>
                        handleBookingUpdate(selectedBooking.id, {
                          status: e.target.value as BookingStatus,
                        })
                      }
                      className="rounded-full border border-white/20 bg-[#050507] px-4 py-2 text-xs font-semibold text-white focus:border-[#ff4d00] focus:outline-none"
                    >
                      {BOOKING_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <dl className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-zinc-500">Event Type</dt>
                      <dd className="mt-1 font-semibold text-white">
                        {selectedBooking.event_type}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-zinc-500">Preferred Event Date</dt>
                      <dd className="mt-1 font-semibold text-white">
                        {selectedBooking.event_date}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-zinc-500">Requested Services</dt>
                      <dd className="mt-1 font-semibold text-white">
                        {selectedBooking.requested_services.join(", ")}
                      </dd>
                    </div>
                    {selectedBooking.message && (
                      <div className="sm:col-span-2">
                        <dt className="text-zinc-500">Customer Message</dt>
                        <dd className="mt-1 rounded-xl border border-white/10 bg-[#050507] p-3 text-zinc-300">
                          {selectedBooking.message}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="mt-6">
                    <label
                      htmlFor="booking-internal-notes"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                    >
                      Internal Admin Notes (Private)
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
                      placeholder="Add internal follow-up notes..."
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#050507] p-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#ff4d00] focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-zinc-500">
                      Saves automatically when you leave the text box.
                    </p>
                  </div>

                  {/* Create Project from Confirmed Booking (AD-09, BR-02) */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                    {selectedBooking.status === "CONFIRMED" ? (
                      <button
                        type="button"
                        onClick={() => handleCreateProject(selectedBooking.id)}
                        className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#ff621f]"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Create / Open Linked Project</span>
                      </button>
                    ) : (
                      <p className="text-xs text-zinc-400">
                        Set status to <strong className="text-white">CONFIRMED</strong>{" "}
                        before creating a project (Rule BR-02).
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl border border-white/10 bg-[#0b0c10] p-10 text-center text-xs text-zinc-500">
                  Select a booking request to inspect details.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. PROJECTS & PRIVATE DELIVERY (AD-10 to AD-22) */}
        {activeTab === "projects" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-4">
              {projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedProjectId(p.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                    selectedProjectId === p.id
                      ? "border-[#ff4d00] bg-[#12141c]"
                      : "border-white/10 bg-[#0b0c10] hover:border-white/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#ff7b3b]">
                      {p.booking_reference}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {p.internal_status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-white">{p.title}</p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {p.event_date} &bull; {p.event_location}
                  </p>
                </button>
              ))}
              {projects.length === 0 && (
                <p className="rounded-2xl border border-white/10 bg-[#0b0c10] p-6 text-center text-xs text-zinc-500">
                  No projects yet. Confirm a booking in the Bookings tab to create one.
                </p>
              )}
            </div>

            <div className="lg:col-span-8">
              {selectedProject ? (
                <div className="space-y-6 rounded-3xl border border-white/10 bg-[#0b0c10] p-6 sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#ff7b3b]">
                        Linked Booking: {selectedProject.booking_reference}
                      </p>
                      <h2 className="font-display mt-1 text-2xl font-semibold text-white">
                        {selectedProject.title}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-400">
                        {selectedProject.phone_number} &bull; {selectedProject.event_date}{" "}
                        &bull; {selectedProject.event_location}
                      </p>
                    </div>

                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-wider text-zinc-400">
                        Internal Project Status (Private)
                      </label>
                      <select
                        value={selectedProject.internal_status}
                        onChange={(e) =>
                          handleProjectUpdate(selectedProject.id, {
                            internal_status: e.target.value as ProjectInternalStatus,
                          })
                        }
                        className="rounded-full border border-white/20 bg-[#050507] px-4 py-2 text-xs font-semibold text-white focus:border-[#ff4d00] focus:outline-none"
                      >
                        {PROJECT_STATUSES.map((st) => (
                          <option key={st.value} value={st.value}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="project-delivery-notes"
                      className="block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                    >
                      Internal Delivery Notes (Private)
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
                      placeholder="Internal editing or delivery instructions..."
                      className="mt-2 w-full rounded-xl border border-white/15 bg-[#050507] p-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#ff4d00] focus:outline-none"
                    />
                  </div>

                  {/* Private Gallery Controls */}
                  <div className="rounded-2xl border border-white/10 bg-[#050507] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold text-white">
                          Private Delivery Gallery
                        </h3>
                        <p className="text-xs text-zinc-400">
                          Only accessible via unique private link. Never shown in public
                          portfolio.
                        </p>
                      </div>

                      {!selectedGallery && (
                        <button
                          type="button"
                          onClick={() => handleCreateGallery(selectedProject.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#ff4d00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Create Private Delivery Page</span>
                        </button>
                      )}
                    </div>

                    {selectedGallery && (
                      <div className="mt-4 space-y-5">
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#0b0c10] p-3">
                          <code className="flex-1 truncate text-xs text-[#ff7b3b]">
                            /delivery/{selectedGallery.access_token}
                          </code>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopyDeliveryLink(selectedGallery.access_token)
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
                          >
                            {copiedToken === selectedGallery.access_token ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy Link</span>
                              </>
                            )}
                          </button>

                          <a
                            href={`/delivery/${selectedGallery.access_token}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-zinc-200 hover:text-white"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>Open</span>
                          </a>

                          <button
                            type="button"
                            onClick={() =>
                              handleGalleryAction(selectedGallery.id, {
                                regenerate: true,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-[#ff4d00]"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Regenerate</span>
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
                                ? "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                                : "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                            }`}
                          >
                            {selectedGallery.is_active ? (
                              <>
                                <ShieldOff className="h-3 w-3" />
                                <span>Revoke Link</span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-3 w-3" />
                                <span>Reactivate</span>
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
                              ? "Delivered"
                              : "Mark Delivered"}
                          </button>
                        </div>

                        {/* Upload Files OR External Link */}
                        <div className="grid gap-4 md:grid-cols-2">
                          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-[#0b0c10] p-4 text-center hover:border-[#ff4d00]">
                            <Upload className="h-5 w-5 text-[#ff7b3b]" />
                            <span className="mt-2 text-xs font-semibold text-white">
                              {uploading
                                ? "Uploading..."
                                : "Upload Private Photos / Videos"}
                            </span>
                            <span className="mt-0.5 text-[11px] text-zinc-500">
                              Stored privately outside public/
                            </span>
                            <input
                              type="file"
                              multiple
                              disabled={uploading}
                              onChange={(e) =>
                                handleFileUpload(selectedGallery.id, e.target.files)
                              }
                              className="hidden"
                            />
                          </label>

                          <form
                            onSubmit={(e) => handleAddExternalLink(e, selectedGallery.id)}
                            className="space-y-2 rounded-2xl border border-white/10 bg-[#0b0c10] p-4"
                          >
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                              <Link2 className="h-3.5 w-3.5 text-[#ff7b3b]" />
                              <span>Attach External Storage Link</span>
                            </div>
                            <input
                              type="text"
                              value={extFileName}
                              onChange={(e) => setExtFileName(e.target.value)}
                              placeholder="File label (e.g. Wedding Film 4K)"
                              className="w-full rounded-lg border border-white/15 bg-[#050507] px-3 py-1.5 text-xs text-white"
                            />
                            <div className="flex gap-2">
                              <input
                                type="url"
                                value={extUrl}
                                onChange={(e) => setExtUrl(e.target.value)}
                                placeholder="https://..."
                                className="flex-1 rounded-lg border border-white/15 bg-[#050507] px-3 py-1.5 text-xs text-white"
                              />
                              <select
                                value={extMediaType}
                                onChange={(e) =>
                                  setExtMediaType(
                                    e.target.value as "image" | "video" | "other"
                                  )
                                }
                                className="rounded-lg border border-white/15 bg-[#050507] px-2 py-1.5 text-xs text-white"
                              >
                                <option value="image">Image</option>
                                <option value="video">Video</option>
                                <option value="other">Other</option>
                              </select>
                            </div>
                            <button
                              type="submit"
                              className="w-full rounded-full bg-white/10 py-1.5 text-xs font-semibold text-white hover:bg-[#ff4d00]"
                            >
                              Add Link
                            </button>
                          </form>
                        </div>

                        {/* Deliverables List */}
                        <div className="space-y-2">
                          {selectedDeliverables.map((d) => (
                            <div
                              key={d.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0b0c10] px-4 py-3 text-xs"
                            >
                              <div>
                                <p className="font-semibold text-white">
                                  {d.file_name}{" "}
                                  <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-zinc-300">
                                    v{d.version}
                                  </span>
                                </p>
                                <p className="text-[11px] text-zinc-500">
                                  {d.media_type} &bull; {d.storage_mode}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleDeliverablePerm(d, "allow_preview")
                                  }
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                    d.allow_preview
                                      ? "bg-emerald-500/20 text-emerald-300"
                                      : "bg-white/5 text-zinc-500"
                                  }`}
                                >
                                  <Eye className="h-3 w-3" />
                                  <span>Preview</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleDeliverablePerm(d, "allow_download")
                                  }
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                    d.allow_download
                                      ? "bg-emerald-500/20 text-emerald-300"
                                      : "bg-white/5 text-zinc-500"
                                  }`}
                                >
                                  <Download className="h-3 w-3" />
                                  <span>Download</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteDeliverable(d)}
                                  aria-label={`Delete ${d.file_name}`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                          {selectedDeliverables.length === 0 && (
                            <p className="text-xs text-zinc-500">
                              No deliverables uploaded yet.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-3xl border border-white/10 bg-[#0b0c10] p-10 text-center text-xs text-zinc-500">
                  Select a project to manage deliverables and private delivery access.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. REVISION MANAGEMENT (AD-23 to AD-28) */}
        {activeTab === "revisions" && (
          <div className="space-y-4">
            {revisions.map((rev) => {
              const proj = projects.find((p) => p.id === rev.project_id);
              return (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-white/10 bg-[#0b0c10] p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#ff7b3b]">
                        {proj?.title || "Project"} &bull;{" "}
                        {rev.file_name_snapshot || "General Gallery"}
                      </p>
                      <p className="mt-2 text-sm text-white">
                        {rev.customer_description}
                      </p>
                      {rev.explanation && (
                        <p className="mt-1 text-xs text-zinc-400">{rev.explanation}</p>
                      )}
                    </div>

                    <select
                      aria-label="Revision decision"
                      value={rev.decision}
                      onChange={(e) =>
                        handleRevisionDecision(
                          rev.id,
                          e.target.value as RevisionDecision,
                          rev.admin_notes,
                          rev.response_details
                        )
                      }
                      className="rounded-full border border-white/20 bg-[#050507] px-4 py-2 text-xs font-semibold text-white focus:border-[#ff4d00] focus:outline-none"
                    >
                      {REVISION_DECISIONS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      defaultValue={rev.response_details || ""}
                      placeholder="Client-visible decision note..."
                      onBlur={(e) =>
                        handleRevisionDecision(
                          rev.id,
                          rev.decision,
                          rev.admin_notes,
                          e.target.value
                        )
                      }
                      className="rounded-xl border border-white/15 bg-[#050507] px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                    />
                    <input
                      type="text"
                      defaultValue={rev.admin_notes || ""}
                      placeholder="Internal admin decision note (private)..."
                      onBlur={(e) =>
                        handleRevisionDecision(
                          rev.id,
                          rev.decision,
                          e.target.value,
                          rev.response_details
                        )
                      }
                      className="rounded-xl border border-white/15 bg-[#050507] px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                    />
                  </div>
                </div>
              );
            })}
            {revisions.length === 0 && (
              <div className="rounded-3xl border border-white/10 bg-[#0b0c10] p-10 text-center text-xs text-zinc-500">
                No revision requests submitted by clients yet.
              </div>
            )}
          </div>
        )}

        {/* 5. WEBSITE CONTENT MANAGEMENT (AD-29 to AD-32) */}
        {activeTab === "content" && (
          <div className="space-y-8">
            {/* Services CMS */}
            <div className="rounded-3xl border border-white/10 bg-[#0b0c10] p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold">Services</h2>
                <button
                  type="button"
                  onClick={() => handleSaveCms(cms)}
                  className="rounded-full bg-[#ff4d00] px-5 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
                >
                  Save All Content Changes
                </button>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {cms.services.map((svc, idx) => (
                  <div
                    key={svc.id}
                    className="space-y-2.5 rounded-2xl border border-white/10 bg-[#050507] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={svc.title}
                        onChange={(e) => {
                          const next = [...cms.services];
                          next[idx] = { ...svc, title: e.target.value };
                          setCms({ ...cms, services: next });
                        }}
                        className="flex-1 rounded-lg border border-white/15 bg-[#0b0c10] px-3 py-1.5 text-sm font-semibold text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...cms.services];
                          next[idx] = { ...svc, published: !svc.published };
                          setCms({ ...cms, services: next });
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          svc.published
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-zinc-400"
                        }`}
                      >
                        {svc.published ? "Published" : "Unpublished"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm(`Delete service "${svc.title}"?`)) return;
                          setCms({
                            ...cms,
                            services: cms.services.filter((_, i) => i !== idx),
                          });
                        }}
                        aria-label={`Delete ${svc.title}`}
                        className="text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={svc.shortDescription}
                      onChange={(e) => {
                        const next = [...cms.services];
                        next[idx] = { ...svc, shortDescription: e.target.value };
                        setCms({ ...cms, services: next });
                      }}
                      className="w-full rounded-lg border border-white/15 bg-[#0b0c10] p-2.5 text-xs text-zinc-300"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Portfolio CMS */}
            <div className="rounded-3xl border border-white/10 bg-[#0b0c10] p-6">
              <h2 className="font-display text-lg font-semibold">
                Portfolio Items ({cms.portfolio.length})
              </h2>

              <div className="mt-4 flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-[#050507] p-4">
                <input
                  type="text"
                  value={newPortTitle}
                  onChange={(e) => setNewPortTitle(e.target.value)}
                  placeholder="New portfolio title..."
                  className="flex-1 rounded-lg border border-white/15 bg-[#0b0c10] px-3 py-2 text-xs text-white"
                />
                <select
                  value={newPortCategory}
                  onChange={(e) => setNewPortCategory(e.target.value)}
                  className="rounded-lg border border-white/15 bg-[#0b0c10] px-3 py-2 text-xs text-white"
                >
                  <option value="weddings">Weddings</option>
                  <option value="nikah">Nikah</option>
                  <option value="shimglina">Shimglina</option>
                  <option value="portraits">Portraits</option>
                  <option value="highlights">Highlights</option>
                  <option value="videos">Videos</option>
                </select>
                <input
                  type="text"
                  value={newPortUrl}
                  onChange={(e) => setNewPortUrl(e.target.value)}
                  placeholder="/portfolio/... or https://..."
                  className="flex-1 rounded-lg border border-white/15 bg-[#0b0c10] px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newPortTitle.trim() || !newPortUrl.trim()) return;
                    const slug =
                      newPortTitle
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/(^-|-$)/g, "") +
                      "-" +
                      Date.now().toString(36).slice(-4);
                    const nextCms: CmsDataStore = {
                      ...cms,
                      portfolio: [
                        {
                          slug,
                          title: newPortTitle.trim(),
                          categoryId: newPortCategory,
                          categoryLabel: newPortCategory,
                          summary: newPortTitle.trim(),
                          description: newPortTitle.trim(),
                          location: "Dilla, Ethiopia",
                          mediaType: newPortCategory === "videos" ? "video" : "image",
                          mediaUrl: newPortUrl.trim(),
                          mediaAlt: newPortTitle.trim(),
                          published: true,
                        },
                        ...cms.portfolio,
                      ],
                    };
                    setNewPortTitle("");
                    setNewPortUrl("");
                    handleSaveCms(nextCms);
                  }}
                  className="rounded-full bg-[#ff4d00] px-4 py-2 text-xs font-semibold text-white"
                >
                  Add Item
                </button>
              </div>

              <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
                {cms.portfolio.map((item, idx) => (
                  <div
                    key={item.slug}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050507] px-4 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-white">{item.title}</span>
                      <span className="ml-2 text-zinc-500">{item.categoryId}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...cms.portfolio];
                          next[idx] = { ...item, published: !item.published };
                          setCms({ ...cms, portfolio: next });
                        }}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          item.published
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-zinc-400"
                        }`}
                      >
                        {item.published ? "Published" : "Hidden"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!window.confirm(`Delete portfolio item "${item.title}"?`)) {
                            return;
                          }
                          setCms({
                            ...cms,
                            portfolio: cms.portfolio.filter((_, i) => i !== idx),
                          });
                        }}
                        aria-label={`Delete ${item.title}`}
                        className="text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Contact & Social Settings */}
            <div className="rounded-3xl border border-white/10 bg-[#0b0c10] p-6">
              <h2 className="font-display text-lg font-semibold">
                About, Contact &amp; Social Settings
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-zinc-400">TikTok URL</label>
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
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#050507] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">Telegram URL</label>
                  <input
                    type="url"
                    value={cms.settings.telegramUrl}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: { ...cms.settings, telegramUrl: e.target.value },
                      })
                    }
                    placeholder="https://t.me/dillayd"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#050507] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-zinc-400">Studio Address Note</label>
                  <input
                    type="text"
                    value={cms.settings.addressNote}
                    onChange={(e) =>
                      setCms({
                        ...cms,
                        settings: { ...cms.settings, addressNote: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#050507] px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSaveCms(cms)}
                className="mt-4 rounded-full bg-[#ff4d00] px-5 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
              >
                Save Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
