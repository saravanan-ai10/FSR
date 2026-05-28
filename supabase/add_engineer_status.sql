-- Run this in your Supabase SQL Editor
-- Adds real-time engineer status tracking columns to profiles

ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS engineer_status TEXT DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS active_job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMP WITH TIME ZONE;
