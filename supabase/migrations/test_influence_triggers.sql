-- ============================================
-- Test Influence Score Triggers
-- ============================================
-- Run this to verify triggers are working

-- Check if function exists
SELECT EXISTS (
  SELECT 1 FROM pg_proc 
  WHERE proname = 'update_user_influence_score'
) as function_exists;

-- Check if triggers exist
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE trigger_name IN (
  'update_influence_on_post_change',
  'update_influence_on_like_change',
  'update_influence_on_follow_change'
);

-- Test the function manually on one user
-- Replace 'YOUR_USER_ID' with an actual user ID from your database
-- SELECT update_user_influence_score('YOUR_USER_ID');

-- View current influence scores
SELECT 
  id,
  username,
  influence_score,
  (SELECT COUNT(*) FROM posts WHERE user_id = profiles.id) as post_count,
  (SELECT COALESCE(SUM(likes_count), 0) FROM posts WHERE user_id = profiles.id) as total_likes,
  (SELECT COUNT(*) FROM follows WHERE following_id = profiles.id) as follower_count
FROM profiles
WHERE influence_score IS NOT NULL
ORDER BY influence_score DESC
LIMIT 20;
