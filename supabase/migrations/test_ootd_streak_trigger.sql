-- ============================================
-- Test OOTD Streak Trigger
-- ============================================
-- Run this after applying the fix to verify streaks work

-- 1. Check if the trigger exists and is enabled
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement,
  action_timing
FROM information_schema.triggers
WHERE trigger_name = 'ootd_streak_update_trigger';

-- 2. Check current RLS policies on user_ootd_streaks
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'user_ootd_streaks';

-- 3. Test the trigger manually (replace YOUR_USER_ID and YOUR_POST_ID with real IDs)
-- First, check if user has any existing streak
-- SELECT * FROM user_ootd_streaks WHERE user_id = 'YOUR_USER_ID';

-- Insert a test participation record for today
-- INSERT INTO user_ootd_participation (user_id, post_id, date)
-- VALUES ('YOUR_USER_ID', 'YOUR_POST_ID', CURRENT_DATE);

-- Check if the streak was updated
-- SELECT * FROM user_ootd_streaks WHERE user_id = 'YOUR_USER_ID';

-- 4. View all current streaks
SELECT 
  us.user_id,
  p.username,
  us.current_streak,
  us.longest_streak,
  us.last_post_date,
  us.total_ootd_posts,
  us.updated_at
FROM user_ootd_streaks us
JOIN profiles p ON p.id = us.user_id
ORDER BY us.current_streak DESC, us.longest_streak DESC
LIMIT 20;

-- 5. Check recent OOTD participation
SELECT 
  uop.user_id,
  p.username,
  uop.date,
  uop.post_id,
  uop.created_at
FROM user_ootd_participation uop
JOIN profiles p ON p.id = uop.user_id
ORDER BY uop.created_at DESC
LIMIT 20;
