-- YD Creative Hub — SRS v1.1 Completion Migration
-- Adds deliverable ordering, version replacement linkage, and revision linkage.
-- Also create a PRIVATE Supabase Storage bucket named `private-deliverables`
-- in Dashboard -> Storage (leave "Public bucket" UNCHECKED).

ALTER TABLE public.deliverables
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS revision_id UUID NULL REFERENCES public.revision_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS replaced_from_id UUID NULL;

CREATE INDEX IF NOT EXISTS idx_deliverables_gallery_order
  ON public.deliverables (gallery_id, sort_order ASC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_deliverables_revision_id
  ON public.deliverables (revision_id);
