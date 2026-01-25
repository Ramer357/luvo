import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { Tables } from '@/types/database.types';

// ============================================
// Types
// ============================================

type PostType = Tables<'posts'>;
type ShortProfile = {
  id: string;
  username: string;
  avatar_url: string | null;
  influence_score: number | null;
} | null;

type PostWithProfile = PostType & { profiles: ShortProfile };

type UserOOTDStreak = {
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_post_date: string | null;
  total_ootd_posts: number;
  updated_at: string;
};

type OOTDDailyWinner = {
  id: string;
  date: string;
  winning_post_id: string;
  winner_user_id: string;
  total_likes: number | null;
  created_at: string | null;
};

// ============================================
// Helper Functions
// ============================================

/**
 * Get today's date in UTC format (YYYY-MM-DD)
 */
const getTodayUTC = (): string => {
  return new Date().toISOString().split('T')[0];
};

/**
 * Get start and end of day timestamps for a given date
 */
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

// ============================================
// Query Hooks
// ============================================

/**
 * Fetch all OOTD posts from today, ordered by likes (descending)
 */
export const useGetTodayOOTDPosts = () => {
  const today = getTodayUTC();
  const { start, end } = getDayBounds(today);

  return useQuery({
    queryKey: ['ootd', 'posts', 'today', today],
    queryFn: async (): Promise<PostWithProfile[]> => {
      const { data, error } = await supabase
        .from('posts')
        .select('*, profiles(id, username, avatar_url, influence_score)')
        .eq('is_ootd', true)
        .gte('created_at', start)
        .lte('created_at', end)
        .order('likes_count', { ascending: false });

      if (error) {
        console.error('Error fetching today OOTD posts:', error.message);
        throw new Error(error.message);
      }

      return data || [];
    },
    staleTime: 1000 * 60 * 2, // 2 minutes - refresh frequently for real-time feel
  });
};

/**
 * Check if current user has posted OOTD today
 */
export const useCheckUserPostedOOTDToday = () => {
  const { session } = useAuth();
  const userId = session?.user?.id;
  const today = getTodayUTC();

  return useQuery({
    queryKey: ['ootd', 'user-posted-today', userId, today],
    queryFn: async (): Promise<boolean> => {
      if (!userId) return false;

      const { data, error } = await supabase
        .from('user_ootd_participation')
        .select('id')
        .eq('user_id', userId)
        .eq('date', today)
        .maybeSingle();

      // PGRST116 = no rows returned (expected for no participation)
      if (error && error.code !== 'PGRST116') {
        console.error('Error checking OOTD participation:', error.message);
        throw error;
      }

      return !!data;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes - doesn't change often once posted
  });
};

/**
 * Get current user's OOTD streak stats
 */
export const useGetUserStreak = () => {
  const { session } = useAuth();
  const userId = session?.user?.id;

  return useQuery({
    queryKey: ['ootd', 'streak', userId],
    queryFn: async (): Promise<UserOOTDStreak | null> => {
      if (!userId) return null;

      const { data, error } = await supabase
        .from('user_ootd_streaks')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching user streak:', error.message);
        throw error;
      }

      let streakData: UserOOTDStreak = data ? {
        user_id: data.user_id,
        current_streak: data.current_streak ?? 0,
        longest_streak: data.longest_streak ?? 0,
        last_post_date: data.last_post_date,
        total_ootd_posts: data.total_ootd_posts ?? 0,
        updated_at: data.updated_at ?? new Date().toISOString(),
      } : {
        user_id: userId,
        current_streak: 0,
        longest_streak: 0,
        last_post_date: null,
        total_ootd_posts: 0,
        updated_at: new Date().toISOString(),
      };

      // Check if streak should be reset due to inactivity
      if (streakData.last_post_date) {
        const lastPostDate = new Date(streakData.last_post_date);
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);
        lastPostDate.setUTCHours(0, 0, 0, 0);

        const daysSinceLastPost = Math.floor((today.getTime() - lastPostDate.getTime()) / (1000 * 60 * 60 * 24));

        // If more than 1 day has passed, streak is broken
        if (daysSinceLastPost > 1) {
          console.log(`⚠️  Streak broken: ${daysSinceLastPost} days since last post`);
          streakData.current_streak = 0;
        }
      }

      return streakData;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Get today's top 10 OOTD leaderboard
 */
export const useGetDailyLeaderboard = () => {
  const today = getTodayUTC();
  const { start, end } = getDayBounds(today);

  return useQuery({
    queryKey: ['ootd', 'leaderboard', today],
    queryFn: async (): Promise<PostWithProfile[]> => {
      const { data, error } = await supabase
        .from('posts')
        .select('*, profiles(id, username, avatar_url, influence_score, isVerified, isCEO)')
        .eq('is_ootd', true)
        .gte('created_at', start)
        .lte('created_at', end)
        .order('likes_count', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error fetching leaderboard:', error.message);
        throw new Error(error.message);
      }

      return data || [];
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

/**
 * Get OOTD posts from a specific date
 */
export const useGetOOTDByDate = (date: string | null) => {
  return useQuery({
    queryKey: ['ootd', 'posts', 'by-date', date],
    queryFn: async (): Promise<PostWithProfile[]> => {
      if (!date) return [];

      const { start, end } = getDayBounds(date);

      const { data, error } = await supabase
        .from('posts')
        .select('*, profiles(id, username, avatar_url, influence_score, isVerified, isCEO)')
        .eq('is_ootd', true)
        .gte('created_at', start)
        .lte('created_at', end)
        .order('likes_count', { ascending: false});

      if (error) {
        console.error('Error fetching OOTD by date:', error.message);
        throw new Error(error.message);
      }

      return data || [];
    },
    enabled: !!date,
    staleTime: 1000 * 60 * 30, // 30 minutes - archive data doesn't change much
  });
};

/**
 * Get dates within a range that have OOTD posts (for calendar marking)
 */
export const useGetOOTDArchiveDates = (startDate: string, endDate: string) => {
  return useQuery({
    queryKey: ['ootd', 'archive-dates', startDate, endDate],
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase
        .from('posts')
        .select('created_at')
        .eq('is_ootd', true)
        .gte('created_at', startDate + 'T00:00:00.000Z')
        .lte('created_at', endDate + 'T23:59:59.999Z');

      if (error) {
        console.error('Error fetching archive dates:', error.message);
        throw new Error(error.message);
      }

      // Extract unique dates from created_at timestamps
      const uniqueDates = [...new Set(data?.map(post => post.created_at.split('T')[0]) || [])];
      return uniqueDates;
    },
    enabled: !!startDate && !!endDate,
    staleTime: 1000 * 60 * 30, // 30 minutes
  });
};

/**
 * Get the daily winner for a specific date
 */
export const useGetDailyWinner = (date: string) => {
  return useQuery({
    queryKey: ['ootd', 'winner', date],
    queryFn: async (): Promise<OOTDDailyWinner | null> => {
      const { data, error } = await supabase
        .from('ootd_daily_winners')
        .select('*')
        .eq('date', date)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching daily winner:', error.message);
        throw error;
      }

      return data;
    },
    enabled: !!date,
    staleTime: 1000 * 60 * 30, // 30 minutes
  });
};

// ============================================
// Mutation Hooks
// ============================================

/**
 * Create OOTD participation record (called when user posts OOTD)
 */
export const useCreateOOTDParticipation = () => {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async ({ postId, date }: { postId: string; date: string }) => {
      if (!session?.user?.id) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('user_ootd_participation')
        .insert({
          user_id: session.user.id,
          post_id: postId,
          date: date,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating participation:', error.message);
        throw new Error(error.message);
      }

      return data;
    },
    onSuccess: (data) => {
      const today = getTodayUTC();
      const userId = session?.user?.id;
      // Invalidate relevant queries - use exact keys and partial keys for comprehensive invalidation
      queryClient.invalidateQueries({ queryKey: ['ootd', 'user-posted-today'] });
      queryClient.invalidateQueries({ queryKey: ['ootd', 'user-posted-today', userId, today] });
      queryClient.invalidateQueries({ queryKey: ['ootd', 'streak'] });
      queryClient.invalidateQueries({ queryKey: ['ootd', 'streak', userId] });
      queryClient.invalidateQueries({ queryKey: ['ootd', 'posts', 'today'] });
      queryClient.invalidateQueries({ queryKey: ['ootd', 'posts', 'today', today] });
    },
  });
};

/**
 * Save the daily winner (called at end of day or manually)
 */
export const useSaveDailyWinner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      postId,
      userId,
      date,
      totalLikes,
    }: {
      postId: string;
      userId: string;
      date: string;
      totalLikes: number;
    }) => {
      const { data, error } = await supabase
        .from('ootd_daily_winners')
        .upsert(
          {
            date,
            winning_post_id: postId,
            winner_user_id: userId,
            total_likes: totalLikes,
          },
          { onConflict: 'date' } // Update if winner for this date already exists
        )
        .select()
        .single();

      if (error) {
        console.error('Error saving daily winner:', error.message);
        throw new Error(error.message);
      }

      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ootd', 'winner', data.date] });
      queryClient.invalidateQueries({ queryKey: ['ootd', 'winners'] });
    },
  });
};

/**
 * Update user's streak manually (mostly handled by trigger, but useful for testing)
 */
export const useUpdateStreak = () => {
  const queryClient = useQueryClient();
  const { session } = useAuth();

  return useMutation({
    mutationFn: async ({
      currentStreak,
      longestStreak,
      lastPostDate,
    }: {
      currentStreak: number;
      longestStreak: number;
      lastPostDate: string;
    }) => {
      if (!session?.user?.id) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('user_ootd_streaks')
        .upsert(
          {
            user_id: session.user.id,
            current_streak: currentStreak,
            longest_streak: longestStreak,
            last_post_date: lastPostDate,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )
        .select()
        .single();

      if (error) {
        console.error('Error updating streak:', error.message);
        throw new Error(error.message);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ootd', 'streak', session?.user?.id] });
    },
  });
};
