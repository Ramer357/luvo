-- ============================================
-- Fix Notification Types Check Constraint
-- ============================================
-- Add missing notification types to the check constraint
-- so that new notification types like 'friend_activity', 'post_saved', 
-- 'fashion_match', 'milestone', 'trending_post', 'ootd_streak_reminder',
-- 'ootd_winner', and 'ootd_leaderboard' are allowed.

-- First, drop the existing constraint
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;

-- Create a new constraint with all notification types
ALTER TABLE notifications 
ADD CONSTRAINT notifications_type_check 
CHECK (type IN (
    'like',
    'comment',
    'follow',
    'friend_request',
    'outfit_shared',
    'system',
    'reaction',
    'ootd_streak_reminder',
    'ootd_winner',
    'ootd_leaderboard',
    'trending_post',
    'milestone',
    'friend_activity',
    'post_saved',
    'fashion_match'
));
