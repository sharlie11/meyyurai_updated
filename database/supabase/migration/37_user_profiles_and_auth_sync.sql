-- 37_user_profiles_and_auth_sync.sql
-- Complete Authentication & User Profile Schema for Meyyurai
-- 1. Creates public.user_profiles linked 1:1 with auth.users
-- 2. Enforces unique profile/email constraints & strict Row Level Security (RLS)
-- 3. Cleans up any conflicting legacy triggers (v2/v3/v4) that cause "Database error saving new user"
-- 4. Atomically syncs new Email/Password & Google OAuth users into public.user_profiles & public.profiles

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Core user_profiles table (no plaintext passwords stored; handled solely by Supabase Auth)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  phone_number TEXT,
  profile_picture TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'email',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate email profiles (case-insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS user_profiles_email_unique_idx
  ON public.user_profiles (LOWER(email))
  WHERE email IS NOT NULL AND email <> '';

-- Auto-update updated_at timestamp on edits
DROP TRIGGER IF EXISTS set_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER set_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Enable Row Level Security (RLS) so users can only view/insert/update their own profile
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own user_profile" ON public.user_profiles;
CREATE POLICY "Users can view own user_profile"
  ON public.user_profiles
  FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own user_profile" ON public.user_profiles;
CREATE POLICY "Users can insert own user_profile"
  ON public.user_profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own user_profile" ON public.user_profiles;
CREATE POLICY "Users can update own user_profile"
  ON public.user_profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Ensure legacy public.profiles has expected columns & self-insert policy
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS phone_number TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'English',
  ADD COLUMN IF NOT EXISTS onboarded BOOLEAN DEFAULT TRUE;

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 3. Clean up any conflicting legacy triggers on auth.users that block signups
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_v2 ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_v3 ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_v4 ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;

-- 4. Atomic Auth Trigger Sync (supports Email/Password signup & Google OAuth first/repeated logins)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  extracted_name TEXT;
  extracted_phone TEXT;
  extracted_avatar TEXT;
  extracted_provider TEXT;
BEGIN
  extracted_name := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
    NULLIF(NEW.raw_user_meta_data->>'name', ''),
    NULLIF(NEW.raw_user_meta_data->>'given_name', ''),
    split_part(COALESCE(NEW.email, ''), '@', 1)
  );

  extracted_phone := COALESCE(
    NULLIF(NEW.phone, ''),
    NULLIF(NEW.raw_user_meta_data->>'phone_number', ''),
    NULLIF(NEW.raw_user_meta_data->>'phone', '')
  );

  extracted_avatar := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'avatar_url', ''),
    NULLIF(NEW.raw_user_meta_data->>'picture', ''),
    NULLIF(NEW.raw_user_meta_data->>'profile_picture', '')
  );

  extracted_provider := COALESCE(
    NULLIF(NEW.raw_app_meta_data->>'provider', ''),
    NULLIF(NEW.raw_user_meta_data->>'auth_provider', ''),
    'email'
  );

  -- Upsert public.user_profiles (idempotent; preserves user edits on repeated logins)
  INSERT INTO public.user_profiles (
    id,
    full_name,
    email,
    phone_number,
    profile_picture,
    auth_provider,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    extracted_name,
    LOWER(NEW.email),
    extracted_phone,
    extracted_avatar,
    extracted_provider,
    COALESCE(NEW.created_at, NOW()),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(LOWER(EXCLUDED.email), public.user_profiles.email),
    full_name = COALESCE(NULLIF(public.user_profiles.full_name, ''), EXCLUDED.full_name),
    phone_number = COALESCE(NULLIF(public.user_profiles.phone_number, ''), EXCLUDED.phone_number),
    profile_picture = COALESCE(EXCLUDED.profile_picture, public.user_profiles.profile_picture),
    auth_provider = COALESCE(NULLIF(EXCLUDED.auth_provider, ''), public.user_profiles.auth_provider),
    updated_at = NOW();

  -- Maintain backward compatibility with public.users & public.profiles (fault-tolerant)
  BEGIN
    INSERT INTO public.users (id, email, phone_number, created_at, last_active_at)
    VALUES (NEW.id, LOWER(NEW.email), extracted_phone, COALESCE(NEW.created_at, NOW()), NOW())
    ON CONFLICT (id) DO UPDATE SET
      email = COALESCE(LOWER(EXCLUDED.email), public.users.email),
      phone_number = COALESCE(EXCLUDED.phone_number, public.users.phone_number),
      last_active_at = NOW();
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Non-fatal public.users sync warning for %: %', NEW.id, SQLERRM;
  END;

  BEGIN
    INSERT INTO public.profiles (
      id,
      full_name,
      email,
      phone_number,
      avatar_url,
      preferred_language,
      onboarded,
      created_at,
      updated_at
    )
    VALUES (
      NEW.id,
      extracted_name,
      LOWER(NEW.email),
      extracted_phone,
      extracted_avatar,
      'English',
      TRUE,
      COALESCE(NEW.created_at, NOW()),
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name),
      email = COALESCE(LOWER(EXCLUDED.email), public.profiles.email),
      phone_number = COALESCE(NULLIF(public.profiles.phone_number, ''), EXCLUDED.phone_number),
      avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
      updated_at = NOW();
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Non-fatal public.profiles sync warning for %: %', NEW.id, SQLERRM;
  END;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE OF email, phone, raw_user_meta_data, raw_app_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Backfill any existing auth.users rows safely into public.user_profiles
INSERT INTO public.user_profiles (
  id,
  full_name,
  email,
  phone_number,
  profile_picture,
  auth_provider,
  created_at,
  updated_at
)
SELECT
  au.id,
  COALESCE(
    NULLIF(au.raw_user_meta_data->>'full_name', ''),
    NULLIF(au.raw_user_meta_data->>'name', ''),
    split_part(COALESCE(au.email, ''), '@', 1)
  ),
  LOWER(au.email),
  COALESCE(
    NULLIF(au.phone, ''),
    NULLIF(au.raw_user_meta_data->>'phone_number', ''),
    NULLIF(au.raw_user_meta_data->>'phone', '')
  ),
  COALESCE(
    NULLIF(au.raw_user_meta_data->>'avatar_url', ''),
    NULLIF(au.raw_user_meta_data->>'picture', '')
  ),
  COALESCE(NULLIF(au.raw_app_meta_data->>'provider', ''), 'email'),
  COALESCE(au.created_at, NOW()),
  NOW()
FROM auth.users au
ON CONFLICT (id) DO NOTHING;

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
