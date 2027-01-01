-- =========================================================================
-- PooPal — Supabase Database Setup
-- =========================================================================
-- How to use:
--   1. Open your Supabase project dashboard
--   2. Click "SQL Editor" in the left sidebar
--   3. Click "New query"
--   4. Copy & paste everything in this file, then click "Run"
-- =========================================================================

-- 1. Friends table
CREATE TABLE IF NOT EXISTS public.friends (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '🦄',
  color TEXT NOT NULL DEFAULT '#FF6B6B',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Poo logs table
CREATE TABLE IF NOT EXISTS public.logs (
  id TEXT PRIMARY KEY,
  friend_id TEXT NOT NULL REFERENCES public.friends(id) ON DELETE CASCADE,
  timestamp TEXT NOT NULL,
  location_name TEXT NOT NULL DEFAULT 'Home',
  location_category TEXT NOT NULL DEFAULT 'Home',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  consistency INTEGER NOT NULL CHECK (consistency >= 1 AND consistency <= 7),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_friend_id ON public.logs(friend_id);
CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON public.logs(timestamp DESC);

-- 3. Enable Row Level Security (RLS) with open squad access for the app
ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "PooPal friends public access" ON public.friends;
CREATE POLICY "PooPal friends public access"
  ON public.friends
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "PooPal logs public access" ON public.logs;
CREATE POLICY "PooPal logs public access"
  ON public.logs
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- 4. Seed a starter profile if the table is empty
INSERT INTO public.friends (id, name, emoji, color)
VALUES ('friend-me', 'Me', '👑', '#FF6B6B')
ON CONFLICT (id) DO NOTHING;
