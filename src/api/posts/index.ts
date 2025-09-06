import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { Tables } from '@/types/database.types';

type PostType = Tables<'posts'>;
type ShortProfile = {
    id: string,
    username: string,
    avatar_url: string | null,
}
type PostWithProfile = PostType & { profiles: ShortProfile };

export const useGetAllPosts = () => {
  const { session } = useAuth();
  const userId = session?.user?.id;

  return useQuery({
    queryKey: ['posts', 'feed', userId],
    queryFn: async (): Promise<PostWithProfile[]> => {
      // 1. Fetch all posts with profiles
      let { data: posts, error } = await supabase
        .from('posts')
        .select('*, profiles(username, avatar_url, id)')
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      if (!posts) return [];
      if (!userId) return posts;

      // 2. Fetch user interactions in parallel
      const [
        { data: liked },
        { data: saved },
        { data: reported },
        { data: following },
        { data: closeFriends }
      ] = await Promise.all([
        supabase.from('likes').select('post_id').eq('user_id', userId),
        supabase.from('saved').select('post_id').eq('user_id', userId),
        supabase.from('post-reports').select('post_id').eq('user_id', userId),
        supabase.from('follows').select('following_id').eq('follower_id', userId),
        supabase.from('close-friends').select('user_id').eq('friend_id', userId)
      ]);

      const followedIds = following?.map(f => f.following_id) || [];
      const interactedPostIds = [
        ...(liked?.map(l => l.post_id) || []),
        ...(saved?.map(s => s.post_id) || []),
        ...(reported?.map(r => r.post_id) || []),
      ];
      const closeFriendUserIds = closeFriends?.map(f => f.user_id) || [];

      // 3. Filter and score posts
      const visiblePosts = posts.filter(post => {
        if (!post.is_close_friends) return true;
        return post.user_id === userId || closeFriendUserIds.includes(post.user_id);
      });

      // 4. Score posts for algorithm
      const scoredPosts = visiblePosts.map(post => {
        let score = 0;
        if (!interactedPostIds.includes(post.id)) score += 2;
        if (followedIds.includes(post.profiles?.id)) score += 1;
        if (post.is_close_friends && closeFriendUserIds.includes(post.user_id)) score += 4;
        score += Math.max(0, 10000 - (Date.now() - new Date(post.created_at).getTime()) / 1000);
        return { ...post, _score: score };
      });

      // 5. Sort by score
      return scoredPosts.sort((a, b) => b._score - a._score);
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
    refetchOnWindowFocus: true,
    refetchOnMount: true,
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
    return useQuery<PostType[]>({
        queryKey:['posts', userId],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('posts')
                .select('*, profiles(username, avatar_url, id)')
                .eq('user_id', userId)
                .order('created_at', {ascending: false});
            if(error) throw new Error(error.message);

            return data;
        },
    })
}
export const useGetPostById = (postId: string) => {
    return useQuery<PostWithProfile>({
        queryKey:['posts', postId],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('posts')
                .select('*,profiles(*)')
                .eq('id', postId)
                .single();
            if(error) throw new Error(error.message);

            return data;
        },
    })
}
export const useGetPostsByStyle = (style: string) => {
    return useQuery<PostType[]>({
        queryKey:['posts', style],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('posts')
                .select('*, profiles(username, avatar_url)')
                .eq('styles', style)
                .order('created_at', {ascending: false});
            if(error) throw new Error(error.message);

            return data;
        },
    })
}