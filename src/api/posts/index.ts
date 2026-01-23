import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { Tables } from '@/types/database.types';

type PostType = Tables<'posts'>;
type ShortProfile = {
  id: string,
  username: string,
  avatar_url: string | null,
  influence_score: number | null
} | null

type PostWithProfile = PostType & { profiles: ShortProfile };

export const useGetAllPosts = () => {
  const { session } = useAuth();
  const userId = session?.user?.id;

  return useQuery({
    queryKey: ['posts', 'feed', userId],
    queryFn: async (): Promise<PostWithProfile[]> => {
      // 1️⃣ Fetch all posts with user profiles
      let { data: posts, error } = await supabase
        .from('posts')
        .select('*, profiles(username, avatar_url, id, influence_score)')
        .neq('is_ootd', true)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      if (!posts) return [];
      if (!userId) return posts;

      // 2️⃣ Fetch user interactions in parallel
      const [
        { data: liked },
        { data: saved },
        { data: reported },
        { data: following },
        { data: closeFriends },
        { data: blockedByMe },
        { data: blockedMe }
      ] = await Promise.all([
        supabase.from('likes').select('post_id').eq('user_id', userId),
        supabase.from('saved').select('post_id').eq('user_id', userId),
        supabase.from('post-reports').select('post_id').eq('user_id', userId),
        supabase.from('follows').select('following_id').eq('follower_id', userId),
        supabase.from('close-friends').select('user_id').eq('friend_id', userId),
        supabase.from('blocks').select('blocked_id').eq('blocker_id', userId),
        supabase.from('blocks').select('blocker_id').eq('blocked_id', userId)
      ]);

      const followedIds = following?.map(f => f.following_id) || [];
      const interactedPostIds = [
        ...(liked?.map(l => l.post_id) || []),
        ...(saved?.map(s => s.post_id) || []),
        ...(reported?.map(r => r.post_id) || []),
      ];
      const closeFriendUserIds = closeFriends?.map(f => f.user_id) || [];

      // Create set of blocked user IDs (two-way blocking)
      const blockedUserIds = new Set([
        ...(blockedByMe?.map(b => b.blocked_id) || []),
        ...(blockedMe?.map(b => b.blocker_id) || [])
      ]);

      // 3️⃣ Filter out posts the user shouldn't see
      const visiblePosts = posts.filter(post => {
        // ⚠️ CRITICAL FIX: Skip posts with missing profile data to prevent crashes when rendering
        if (!post.profiles) {
          console.warn('⚠️ Post missing profile data, filtering out:', post.id);
          return false;
        }

        // Hide posts from blocked users (two-way)
        if (blockedUserIds.has(post.user_id ?? '')) return false;

        // Filter close-friends posts
        if (!post.is_close_friends) return true;
        return post.user_id === userId || closeFriendUserIds.includes(post?.user_id ?? '');
      });

      // 4️⃣ Assign score per post
      const now = Date.now();
      const scoredPosts = visiblePosts.map(post => {
        let score = 0;

        // 👥 Relationship-based
        if (followedIds.includes(post?.user_id ?? '')) score += 5;
        if (post.is_close_friends && closeFriendUserIds.includes(post?.user_id ?? '')) score += 10;

        // 💬 Engagement-based
        if (!interactedPostIds.includes(post.id)) score += 2; // prioritize unseen posts

        // 🧩 Content-based (links/outfit parts)
        if (Array.isArray(post.links) && post.links.length > 0) {
          score += post.links.length * 1.5; // more outfit parts = higher visibility
        }

        // 📈 Creator influence (if profile has influence_score)
        const influence = post.profiles?.influence_score || 0;
        score += influence * 0.8;

        // ⏰ Recency bonus — exponential decay
        const ageInHours = (now - new Date(post.created_at).getTime()) / (1000 * 60 * 60);
        const freshnessBoost = Math.exp(-ageInHours / 24) * 10; // decays over 24h
        score += freshnessBoost;

        return { ...post, _score: score };
      });

      // 5️⃣ Sort descending by total score
      return scoredPosts.sort((a, b) => b._score - a._score);
    },
    staleTime: 1000 * 60 * 5, // Data stays fresh for 5 minutes
    gcTime: 1000 * 60 * 30, // Keep in cache for 30 minutes
    refetchOnWindowFocus: false, // Don't refetch when window regains focus
    refetchOnMount: false, // Use cached data if available and fresh
  });
};


// // Prefetch posts for better performance
// export const usePrefetchPosts = () => {
//   const queryClient = useQueryClient();
//   const { session } = useAuth();

//   return () => {
//     queryClient.prefetchQuery({
//       queryKey: ['posts', 'feed', session?.user?.id],
//       queryFn: () => {}, // Same as above
//       staleTime: 1000 * 60 * 5,
//     });
//   };
// };

export const useGetPostsByUser = (userId: string) => {
  const { session } = useAuth();
  const currentUserId = session?.user?.id;

  return useQuery<PostType[]>({
    queryKey: ['posts', userId],
    queryFn: async () => {
      // Check if current user is blocked (two-way check)
      if (currentUserId && currentUserId !== userId) {
        const { data: blockCheck } = await supabase
          .from('blocks')
          .select('id')
          .or(`and(blocker_id.eq.${userId},blocked_id.eq.${currentUserId}),and(blocker_id.eq.${currentUserId},blocked_id.eq.${userId})`)
          .maybeSingle();

        // If block exists (either direction), return empty array
        if (blockCheck) {
          return [];
        }
      }

      const { data, error } = await supabase
        .from('posts')
        .select('*, profiles(username, avatar_url, id)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);

      return data;
    },
  })
}
export const useGetPostById = (postId: string) => {
  const { session } = useAuth();
  const currentUserId = session?.user?.id;

  return useQuery<PostWithProfile>({
    queryKey: ['posts', postId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*,profiles(id, username,avatar_url, influence_score)')
        .eq('id', postId)
        .single();
      if (error) throw new Error(error.message);

      // Check if viewer is blocked by post owner (two-way check)
      if (currentUserId && data.user_id && currentUserId !== data.user_id) {
        const { data: blockCheck } = await supabase
          .from('blocks')
          .select('id')
          .or(`and(blocker_id.eq.${data.user_id},blocked_id.eq.${currentUserId}),and(blocker_id.eq.${currentUserId},blocked_id.eq.${data.user_id})`)
          .maybeSingle();

        if (blockCheck) {
          throw new Error('This post is not accessible');
        }
      }

      return data;
    },
  })
}
export const useGetPostsByStyle = (style: string) => {
  return useQuery<PostType[]>({
    queryKey: ['posts', style],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*, profiles(username, avatar_url)')
        .eq('styles', style)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);

      return data;
    },
  })
}

// Helper function to shuffle array
function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

export const useGetWeeklyThemePosts = () => {
  return useQuery<PostWithProfile[]>({
    queryKey: ['posts', 'weeklyTheme'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*, profiles(id, username, avatar_url, influence_score)')
        .eq('is_weekly_theme', true)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);

      // Shuffle the posts for variety
      return shuffleArray(data || []);
    },
    staleTime: 1000 * 60 * 5, // Data stays fresh for 5 minutes
    gcTime: 1000 * 60 * 30, // Keep in cache for 30 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: false, // Use cached data if available and fresh
  });
}