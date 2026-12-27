-- YD Creative Hub — Administrator & Client SRS v1.1 Migration
-- Extends booking_requests and adds projects, delivery_galleries, deliverables, revision_requests, and website_content

ALTER TABLE public.booking_requests
  ADD COLUMN IF NOT EXISTS internal_notes TEXT NULL;

ALTER TABLE public.booking_requests
  DROP CONSTRAINT IF EXISTS booking_requests_status_check;

ALTER TABLE public.booking_requests
  ADD CONSTRAINT booking_requests_status_check
  CHECK (status IN ('NEW', 'REVIEWING', 'CONTACTED', 'CONFIRMED', 'CANCELLED', 'ARCHIVED'));

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES public.booking_requests(id) ON DELETE RESTRICT,
  title VARCHAR(180) NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone_number VARCHAR(40) NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  event_date DATE NOT NULL,
  event_location TEXT NOT NULL,
  internal_status VARCHAR(40) NOT NULL DEFAULT 'BOOKING_CONFIRMED' CHECK (
    internal_status IN (
      'BOOKING_CONFIRMED',
      'EVENT_COMPLETED',
      'EDITING_IN_PROGRESS',
      'READY_FOR_DELIVERY',
      'DELIVERED',
      'REVISION_REQUESTED',
      'REVISION_IN_PROGRESS',
      'COMPLETED',
      'ARCHIVED'
    )
  ),
  delivery_notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_internal_status ON public.projects (internal_status);

CREATE TABLE IF NOT EXISTS public.delivery_galleries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL UNIQUE REFERENCES public.projects(id) ON DELETE CASCADE,
  access_token VARCHAR(96) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ NULL,
  delivered_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.deliverables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gallery_id UUID NOT NULL REFERENCES public.delivery_galleries(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(120) NOT NULL DEFAULT 'application/octet-stream',
  media_type VARCHAR(20) NOT NULL DEFAULT 'other' CHECK (media_type IN ('image', 'video', 'other')),
  storage_mode VARCHAR(20) NOT NULL DEFAULT 'local' CHECK (storage_mode IN ('local', 'external', 'supabase')),
  storage_path TEXT NULL,
  external_url TEXT NULL,
  file_size_bytes BIGINT NULL,
  allow_preview BOOLEAN NOT NULL DEFAULT true,
  allow_download BOOLEAN NOT NULL DEFAULT true,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.revision_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  gallery_id UUID NOT NULL REFERENCES public.delivery_galleries(id) ON DELETE CASCADE,
  deliverable_id UUID NULL REFERENCES public.deliverables(id) ON DELETE SET NULL,
  file_name_snapshot VARCHAR(255) NULL,
  customer_description TEXT NOT NULL,
  explanation TEXT NULL,
  decision VARCHAR(32) NOT NULL DEFAULT 'PENDING' CHECK (
    decision IN ('PENDING', 'ACCEPTED', 'DECLINED', 'CLARIFICATION_REQUESTED')
  ),
  admin_notes TEXT NULL,
  response_details TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.website_content_overrides (
  key VARCHAR(64) PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_galleries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revision_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_content_overrides ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.projects, public.delivery_galleries, public.deliverables, public.revision_requests, public.website_content_overrides FROM anon, authenticated;
