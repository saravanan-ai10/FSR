-- Run this in your Supabase SQL Editor to create the initial Owner account.
-- Email: 91007415@datacenter.com
-- Password: Demo@123

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$
DECLARE
  new_user_id UUID;
BEGIN
  -- Check if user already exists
  SELECT id INTO new_user_id FROM auth.users WHERE email = '91007415@datacenter.com';

  IF new_user_id IS NULL THEN
    -- Generate a new UUID
    new_user_id := uuid_generate_v4();

    -- Insert into auth.users
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    )
    VALUES (
      '00000000-0000-0000-0000-000000000000', new_user_id, 'authenticated', 'authenticated', '91007415@datacenter.com',
      crypt('Demo@123', gen_salt('bf')), current_timestamp,
      '{"provider":"email","providers":["email"]}', '{}', current_timestamp, current_timestamp
    );
  ELSE
    -- Update the password and updated_at timestamp
    UPDATE auth.users 
    SET encrypted_password = crypt('Demo@123', gen_salt('bf')),
        updated_at = current_timestamp
    WHERE id = new_user_id;
  END IF;

  -- Upsert profile for the user
  INSERT INTO public.profiles (id, email, full_name, role, engineer_status)
  VALUES (new_user_id, '91007415@datacenter.com', 'System Owner', 'owner', 'free')
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = EXCLUDED.full_name,
      role = EXCLUDED.role,
      engineer_status = EXCLUDED.engineer_status;

END $$;

