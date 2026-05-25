-- Run this in your Supabase SQL Editor to create the initial Owner account.
-- Email: owner@datacenter.com
-- Password: password123

WITH new_user AS (
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000', uuid_generate_v4(), 'authenticated', 'authenticated', 'owner@datacenter.com',
    crypt('password123', gen_salt('bf')), current_timestamp,
    '{"provider":"email","providers":["email"]}', '{}', current_timestamp, current_timestamp
  ) RETURNING id
)
INSERT INTO public.profiles (id, email, full_name, role)
SELECT id, 'owner@datacenter.com', 'System Owner', 'owner'
FROM new_user;
