-- YD Creative Hub — Appendix B: Proposed Database Structure
-- Table: booking_requests
-- Target: Supabase PostgreSQL

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.booking_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number VARCHAR(32) NOT NULL UNIQUE,
  customer_name VARCHAR(120) NOT NULL CHECK (char_length(btrim(customer_name)) > 0),
  phone_number VARCHAR(40) NOT NULL CHECK (char_length(btrim(phone_number)) >= 7),
  event_type VARCHAR(100) NOT NULL CHECK (char_length(btrim(event_type)) > 0),
  requested_services JSONB NOT NULL CHECK (jsonb_typeof(requested_services) = 'array' AND jsonb_array_length(requested_services) >= 1),
  event_date DATE NOT NULL,
  event_location TEXT NOT NULL CHECK (char_length(btrim(event_location)) > 0),
  message TEXT NULL CHECK (message IS NULL OR char_length(message) <= 1000),
  status VARCHAR(20) NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'REVIEWING', 'CONTACTED', 'CONFIRMED', 'ARCHIVED')),
  client_request_id VARCHAR(64) NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- B.2 Suggested Constraints and Indexes
CREATE INDEX IF NOT EXISTS idx_booking_requests_created_at
  ON public.booking_requests (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_booking_requests_event_date
  ON public.booking_requests (event_date);

-- Least-privilege database access:
-- Enable RLS and grant NO public anon/authenticated SELECT/INSERT/UPDATE/DELETE policies.
-- All inserts occur strictly via protected server-side routes using the service role key.
ALTER TABLE public.booking_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.booking_requests FROM anon, authenticated;
