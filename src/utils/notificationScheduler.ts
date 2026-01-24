/**
 * Notification Scheduler & Automation
 * Handles automated notifications based on user activity and engagement
 */

import { supabase } from '@/lib/supabase';
import { NotificationHelpers } from '@/api/notificationAPI';

// ============================================
// OOTD Notifications
// ============================================

/**
 * Check for users who haven't posted OOTD today and send reminders
 * Should be called in the evening (e.g., 6 PM)
 */
export const sendOOTDStreakReminders = async () => {
  try {
    const today = new Date().toISOString().split('T')[0];

    // Get all users with active streaks who haven't posted today
    const { data: streaks, error: streaksError } = await supabase
      .from('user_ootd_streaks')
      .select('user_id, current_streak, last_post_date')
      .gt('current_streak', 0); // Only users with active streaks

    if (streaksError) throw streaksError;

    // Filter users who haven't posted today
    const usersToRemind = streaks?.filter(streak => streak.last_post_date !== today) || [];

    // Send reminders
    for (const user of usersToRemind) {
      if (user.current_streak !== null && user.current_streak !== undefined) {
        await NotificationHelpers.createOOTDStreakReminder(user.user_id, user.current_streak);
      }
    }

    console.log(`✅ Sent ${usersToRemind.length} OOTD streak reminders`);
    return usersToRemind.length;
  } catch (error) {
    console.error('Error sending OOTD streak reminders:', error);
    return 0;
  }
};

/**
 * Announce daily OOTD winner
 * Should be called at end of day (e.g., 11:59 PM)
 */
export const announceOOTDWinner = async () => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const { start, end } = getDayBounds(today);

    // Get top post of the day
    const { data: topPost, error } = await supabase
      .from('posts')
      .select('id, user_id, likes_count')
      .eq('is_ootd', true)
      .gte('created_at', start)
      .lte('created_at', end)
      .order('likes_count', { ascending: false })
      .limit(1)
      .single();

    if (error || !topPost) {
      console.log('No OOTD winner for today');
      return null;
    }

    // Save winner to database
    if (topPost.user_id) {
      await supabase
        .from('ootd_daily_winners')
        .insert({
          date: today,
          winning_post_id: topPost.id,
          winner_user_id: topPost.user_id,
          total_likes: topPost.likes_count || 0,
        });

      // Notify winner
      await NotificationHelpers.createOOTDWinnerNotification(
        topPost.user_id,
        topPost.likes_count || 0,
        today
      );
    }

    console.log(`✅ Announced OOTD winner for ${today}`);
    return topPost;
  } catch (error) {
    console.error('Error announcing OOTD winner:', error);
    return null;
  }
};

/**
 * Check OOTD leaderboard and notify top performers
 * Should be called periodically throughout the day
 */
export const notifyOOTDLeaderboard = async () => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const { start, end } = getDayBounds(today);

    // Get top 10 posts
    const { data: topPosts, error } = await supabase
      .from('posts')
      .select('id, user_id, likes_count')
      .eq('is_ootd', true)
      .gte('created_at', start)
      .lte('created_at', end)
      .order('likes_count', { ascending: false })
      .limit(10);

    if (error || !topPosts) return 0;

    // Notify top 3 users
    let notificationsSent = 0;
    for (let i = 0; i < Math.min(3, topPosts.length); i++) {
      const post = topPosts[i];
      if (post.user_id) {
        await NotificationHelpers.createOOTDLeaderboardNotification(
          post.user_id,
          i + 1,
          post.likes_count || 0
        );
        notificationsSent++;
      }
    }

    console.log(`✅ Sent ${notificationsSent} leaderboard notifications`);
    return notificationsSent;
  } catch (error) {
    console.error('Error notifying OOTD leaderboard:', error);
    return 0;
  }
};

// ============================================
// Engagement Notifications
// ============================================

/**
 * Check for trending posts and notify owners
 * Triggers at 50, 100, 250, 500, 1000 likes
 */
export const checkTrendingPosts = async (postId: string, currentLikes: number) => {
  try {
    const milestones = [50, 100, 250, 500, 1000];
    
    // Check if just hit a milestone
    const hitMilestone = milestones.find(m => currentLikes === m);
    
    if (hitMilestone) {
      const { data: post } = await supabase
        .from('posts')
        .select('user_id')
        .eq('id', postId)
        .single();

      if (post?.user_id) {
        await NotificationHelpers.createTrendingPostNotification(
          post.user_id,
          postId,
          currentLikes
        );
        console.log(`✅ Sent trending notification for post ${postId} at ${currentLikes} likes`);
      }
    }
  } catch (error) {
    console.error('Error checking trending posts:', error);
  }
};

/**
 * Check for user milestones and celebrate them
 */
export const checkUserMilestones = async (
  userId: string,
  type: 'followers' | 'likes' | 'posts',
  count: number
) => {
  try {
    const milestones = [10, 50, 100, 250, 500, 1000, 5000];
    
    // Check if just hit a milestone
    const hitMilestone = milestones.find(m => count === m);
    
    if (hitMilestone) {
      await NotificationHelpers.createMilestoneNotification(userId, type, count);
      console.log(`✅ Sent milestone notification: ${count} ${type}`);
    }
  } catch (error) {
    console.error('Error checking user milestones:', error);
  }
};

/**
 * Notify friends when user posts OOTD
 */
export const notifyFriendsOfActivity = async (
  userId: string,
  activityType: 'ootd',
  postId: string
) => {
  try {
    // Get user's followers
    const { data: followers, error } = await supabase
      .from('follows')
      .select('follower_id')
      .eq('following_id', userId);

    if (error) throw error;

    // Send notifications to followers
    for (const follower of followers || []) {
      await NotificationHelpers.createFriendActivityNotification(
        follower.follower_id,
        userId,
        activityType,
        postId
      );
    }

    console.log(`✅ Notified ${followers?.length || 0} friends of ${activityType} activity`);
    return followers?.length || 0;
  } catch (error) {
    console.error('Error notifying friends:', error);
    return 0;
  }
};

// ============================================
// Helper Functions
// ============================================

const getDayBounds = (dateString: string) => {
  const startOfDay = new Date(dateString);
  startOfDay.setUTCHours(0, 0, 0, 0);

  const endOfDay = new Date(dateString);
  endOfDay.setUTCHours(23, 59, 59, 999);

  return {
    start: startOfDay.toISOString(),
    end: endOfDay.toISOString(),
  };
};
