import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { Tables } from '@/types/database.types';

type Block = Tables<'blocks'>;

/**
 * Handle side effects when blocking a user
 * - Unfollows both directions
 * - Removes close-friends relationships
 * - Deletes notifications between users
 */
async function handleBlockSideEffects(
  blockerId: string,
  blockedId: string
): Promise<void> {
  try {
    // 1. Remove follow relationship (blocker unfollows blocked)
    await supabase
      .from('follows')
      .delete()
      .eq('follower_id', blockerId)
      .eq('following_id', blockedId);

    // 2. Remove reverse follow relationship (blocked unfollows blocker)
    await supabase
      .from('follows')
      .delete()
      .eq('follower_id', blockedId)
      .eq('following_id', blockerId);

    // // 4. Delete notifications from blocked user to blocker
    // await supabase
    //   .from('notifications')
    //   .delete()
    //   .eq('user_id', blockerId)
    //   .eq('sender_id', blockedId);

    // // 5. Delete notifications from blocker to blocked user
    // await supabase
    //   .from('notifications')
    //   .delete()
    //   .eq('user_id', blockedId)
    //   .eq('sender_id', blockerId);

    console.log(`✅ Block side effects completed for ${blockerId} blocking ${blockedId}`);
  } catch (error) {
    console.error('❌ Error handling block side effects:', error);
    // Don't throw - side effects are best-effort
  }
}

/**
 * Mutation hook to block a user
 * Automatically handles unfollowing and removing close-friend status
 */
export function useBlockUser() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  if (!session) throw new Error('No session found');

  return useMutation({
    mutationFn: async ({ blockedUserId }: { blockedUserId: string }) => {
      // First, create the block
      const { data, error } = await supabase
        .from('blocks')
        .insert({
          blocker_id: session.user.id,
          blocked_id: blockedUserId,
        });

      if (error) throw new Error(error.message);

      // Then handle side effects
      await handleBlockSideEffects(session.user.id, blockedUserId);

      return data;
    },
    async onSuccess(_data, variables) {
      // Invalidate block-related queries
      await queryClient.invalidateQueries({
        queryKey: ['blocks', session.user.id, variables.blockedUserId],
      });
      await queryClient.invalidateQueries({
        queryKey: ['blocked-users', session.user.id],
      });

      // FORCE REFETCH follow queries to update UI immediately
      await queryClient.refetchQueries({
        queryKey: ['follows', session.user.id, variables.blockedUserId],
        exact: true,
      });
      await queryClient.refetchQueries({
        queryKey: ['follows', variables.blockedUserId, session.user.id],
        exact: true,
      });

      // Invalidate follow lists
      await queryClient.invalidateQueries({
        predicate: (query) => {
          return ['followinglist', 'followerlist'].includes(
            String(query.queryKey[0])
          );
        },
      });

      // FORCE REFETCH posts to update UI immediately
      await queryClient.refetchQueries({
        queryKey: ['posts', variables.blockedUserId],
        exact: true,
      });

      // Invalidate feed
      await queryClient.invalidateQueries({
        queryKey: ['posts', 'feed', session.user.id],
      });
    },
  });
}

/**
 * Mutation hook to unblock a user
 */
export function useUnblockUser() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  if (!session) throw new Error('No session found');

  return useMutation({
    mutationFn: async ({ blockedUserId }: { blockedUserId: string }) => {
      const { data, error } = await supabase
        .from('blocks')
        .delete()
        .eq('blocker_id', session.user.id)
        .eq('blocked_id', blockedUserId);

      if (error) throw new Error(error.message);
      return data;
    },
    async onSuccess(_data, variables) {
      // Invalidate block-related queries
      await queryClient.invalidateQueries({
        queryKey: ['blocks', session.user.id, variables.blockedUserId],
      });
      await queryClient.invalidateQueries({
        queryKey: ['blocked-users', session.user.id],
      });

      // FORCE REFETCH posts to show them again immediately
      await queryClient.refetchQueries({
        queryKey: ['posts', variables.blockedUserId],
        exact: true,
      });

      // Invalidate feed to potentially show unblocked user's posts
      await queryClient.invalidateQueries({
        queryKey: ['posts', 'feed', session.user.id],
      });
    },
  });
}

/**
 * Query hook to check if current user has blocked someone
 */
export function useIsBlocked(userId: string) {
  const { session } = useAuth();

  if (!session?.user) throw new Error('No user on this session!');

  return useQuery({
    queryKey: ['blocks', session.user.id, userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blocks')
        .select('*')
        .eq('blocker_id', session.user.id)
        .eq('blocked_id', userId)
        .maybeSingle();

      if (error) throw new Error(error.message);
      return data; // Returns null if no block exists, or the block record
    },
    enabled: !!session?.user.id && !!userId,
  });
}

/**
 * Query hook to check if current user is blocked by someone
 */
export function useIsBlockedBy(userId: string) {
  const { session } = useAuth();

  if (!session?.user) throw new Error('No user on this session!');

  return useQuery({
    queryKey: ['blocks', userId, session.user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blocks')
        .select('*')
        .eq('blocker_id', userId)
        .eq('blocked_id', session.user.id)
        .maybeSingle();

      if (error) throw new Error(error.message);
      return data; // Returns null if not blocked, or the block record
    },
    enabled: !!session?.user.id && !!userId,
  });
}

/**
 * Query hook to get all users blocked by current user
 */
export function useGetBlockedUsers() {
  const { session } = useAuth();

  if (!session?.user) throw new Error('No user on this session!');

  return useQuery({
    queryKey: ['blocked-users', session.user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blocks')
        .select('*')
        .eq('blocker_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);
      return data;
    },
    enabled: !!session?.user.id,
  });
}
