-- ============================================
-- OOTD (Outfit of the Day) Feature Migration
-- ============================================
-- This migration adds all necessary tables, indexes, and triggers
-- for the OOTD feature including streak tracking, daily winners,
-- and participation tracking.

-- 1. Add is_ootd field to posts table
-- ============================================
ALTER TABLE posts
ADD COLUMN IF NOT EXISTS is_ootd BOOLEAN DEFAULT FALSE;

-- Update existing posts to have is_ootd = false (if null)
UPDATE posts SET is_ootd = FALSE WHERE is_ootd IS NULL;

-- Create index for OOTD post queries (performance optimization)
CREATE INDEX IF NOT EXISTS idx_posts_is_ootd_created_at
ON posts(is_ootd, created_at DESC)
WHERE is_ootd = TRUE;


-- 2. Create ootd_daily_winners table
-- ============================================
-- Stores the winning post for each day
CREATE TABLE IF NOT EXISTS ootd_daily_winners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date DATE NOT NULL UNIQUE,
  winning_post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  winner_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  total_likes INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT unique_daily_winner UNIQUE(date)
);

-- Indexes for ootd_daily_winners
CREATE INDEX IF NOT EXISTS idx_ootd_daily_winners_date
ON ootd_daily_winners(date DESC);

CREATE INDEX IF NOT EXISTS idx_ootd_daily_winners_user
ON ootd_daily_winners(winner_user_id);


-- 3. Create user_ootd_streaks table
-- ============================================
-- Tracks user streak counts and stats
CREATE TABLE IF NOT EXISTS user_ootd_streaks (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_post_date DATE,
  total_ootd_posts INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for leaderboard queries (sorting by streak)
CREATE INDEX IF NOT EXISTS idx_user_ootd_streaks_current_streak
ON user_ootd_streaks(current_streak DESC);


-- 4. Create user_ootd_participation table
-- ============================================
-- Tracks which users posted OOTD on which days (for blur logic)
CREATE TABLE IF NOT EXISTS user_ootd_participation (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure one OOTD post per user per day
  CONSTRAINT unique_user_date_participation UNIQUE(user_id, date)
);

-- Indexes for participation queries
CREATE INDEX IF NOT EXISTS idx_ootd_participation_user_date
ON user_ootd_participation(user_id, date DESC);

CREATE INDEX IF NOT EXISTS idx_ootd_participation_date
ON user_ootd_participation(date DESC);


-- 5. Create database function for auto-updating streaks
-- ============================================
CREATE OR REPLACE FUNCTION update_ootd_streak()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert or update streak record for the user
  INSERT INTO user_ootd_streaks (
    user_id,
    current_streak,
    longest_streak,
    last_post_date,
    total_ootd_posts
  )
  VALUES (
    NEW.user_id,
    1,
    1,
    NEW.date,
    1
  )
  ON CONFLICT (user_id)
  DO UPDATE SET
    -- Calculate new current streak
    current_streak = CASE
      -- Consecutive day: increment streak
      WHEN user_ootd_streaks.last_post_date = NEW.date - INTERVAL '1 day'
      THEN user_ootd_streaks.current_streak + 1
      -- Streak broken: reset to 1
      WHEN user_ootd_streaks.last_post_date < NEW.date - INTERVAL '1 day'
      THEN 1
      -- Same day (shouldn't happen due to unique constraint): keep current
      ELSE user_ootd_streaks.current_streak
    END,
    -- Update longest streak if current exceeds it
    longest_streak = GREATEST(
      user_ootd_streaks.longest_streak,
      CASE
        WHEN user_ootd_streaks.last_post_date = NEW.date - INTERVAL '1 day'
        THEN user_ootd_streaks.current_streak + 1
        ELSE 1
      END
    ),
    last_post_date = NEW.date,
    total_ootd_posts = user_ootd_streaks.total_ootd_posts + 1,
    updated_at = NOW();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- 6. Create trigger for streak updates
-- ============================================
DROP TRIGGER IF EXISTS ootd_streak_update_trigger ON user_ootd_participation;

CREATE TRIGGER ootd_streak_update_trigger
AFTER INSERT ON user_ootd_participation
FOR EACH ROW
EXECUTE FUNCTION update_ootd_streak();


-- 7. Enable Row Level Security (RLS) on new tables
-- ============================================

-- Enable RLS on ootd_daily_winners
ALTER TABLE ootd_daily_winners ENABLE ROW LEVEL SECURITY;

-- Everyone can read daily winners
CREATE POLICY "Anyone can view daily winners"
ON ootd_daily_winners FOR SELECT
USING (true);

-- Only authenticated users can insert winners (typically via backend function)
CREATE POLICY "Authenticated users can insert winners"
ON ootd_daily_winners FOR INSERT
TO authenticated
WITH CHECK (true);


-- Enable RLS on user_ootd_streaks
ALTER TABLE user_ootd_streaks ENABLE ROW LEVEL SECURITY;

-- Everyone can read streaks
CREATE POLICY "Anyone can view user streaks"
ON user_ootd_streaks FOR SELECT
USING (true);

-- Users can update their own streak (via trigger)
CREATE POLICY "Service role can manage streaks"
ON user_ootd_streaks FOR ALL
TO service_role
USING (true);


-- Enable RLS on user_ootd_participation
ALTER TABLE user_ootd_participation ENABLE ROW LEVEL SECURITY;

-- Everyone can read participation (needed for checking if users posted)
CREATE POLICY "Anyone can view participation"
ON user_ootd_participation FOR SELECT
USING (true);

-- Users can insert their own participation
CREATE POLICY "Users can insert own participation"
ON user_ootd_participation FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);


-- ============================================
-- Migration Complete!
-- ============================================
-- Next steps:
-- 1. Run this migration in your Supabase dashboard
-- 2. Regenerate TypeScript types: npx supabase gen types typescript --project-id dnypqbxkdjvxgnxykhia > src/types/database.types.ts
-- 3. Proceed with implementing the API layer and UI components
