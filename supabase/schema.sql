-- Datacenter ERP - Supabase PostgreSQL Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Custom Types
CREATE TYPE user_role AS ENUM ('owner', 'admin', 'fe', 'intern');
CREATE TYPE job_status AS ENUM ('scheduled', 'ongoing', 'finished');

-- 2. Tables

-- Users Profile Table (Links to auth.users)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role user_role NOT NULL DEFAULT 'fe',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Clients
CREATE TABLE public.clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    contact_email TEXT,
    contact_phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Main Contractors
CREATE TABLE public.contractors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    contact_email TEXT,
    contact_phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Jobs
CREATE TABLE public.jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_number TEXT UNIQUE NOT NULL,
    client_id UUID REFERENCES public.clients(id) ON DELETE RESTRICT,
    contractor_id UUID REFERENCES public.contractors(id) ON DELETE RESTRICT,
    requested_start_time TIMESTAMP WITH TIME ZONE,
    requested_end_time TIMESTAMP WITH TIME ZONE,
    actual_start_time TIMESTAMP WITH TIME ZONE,
    actual_end_time TIMESTAMP WITH TIME ZONE,
    status job_status DEFAULT 'scheduled' NOT NULL,
    summary TEXT,
    arrived_serial_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_by UUID REFERENCES public.profiles(id)
);

-- Job Allocations (Mapping Jobs to Engineers/Interns)
CREATE TABLE public.job_allocations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
    engineer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    allocated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(job_id, engineer_id)
);

-- Job Timestamps / Activity Log
CREATE TABLE public.job_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID REFERENCES public.jobs(id) ON DELETE CASCADE,
    engineer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    start_from_home TIMESTAMP WITH TIME ZONE,
    onsite_arrival TIMESTAMP WITH TIME ZONE,
    activity_start TIMESTAMP WITH TIME ZONE,
    activity_end TIMESTAMP WITH TIME ZONE,
    onsite_depart TIMESTAMP WITH TIME ZONE,
    end_reached_home TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_logs ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read and write (Authorization is handled by Next.js Server Actions)
CREATE POLICY "Allow authenticated full access to profiles" ON public.profiles FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated full access to clients" ON public.clients FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated full access to contractors" ON public.contractors FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated full access to jobs" ON public.jobs FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated full access to job_allocations" ON public.job_allocations FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated full access to job_logs" ON public.job_logs FOR ALL USING (auth.role() = 'authenticated');

-- 4. Real-time Engineer Status Tracking (Added via Alter to avoid circular dependency during table creation)
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS engineer_status TEXT DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS active_job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMP WITH TIME ZONE;
