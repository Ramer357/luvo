import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export default function useLikeFeedChat() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ chat_id }: { chat_id: string }) => {
      const { data, error } = await supabase.from('feed_chat_likes').insert({
        chat_id,
        user_id: session?.user.id ?? 'unknown',
      });

      if (error) throw new Error(error.message);
      return data;
    },

    // 🚀 OPTIMISTIC UPDATE
    onMutate: async ({ chat_id }) => {
      await queryClient.cancelQueries({ queryKey: ['feedChatLikes', chat_id] });

      const previousLikeCount = queryClient.getQueryData<number>(['feedChatLikes', chat_id]);
      const previousIsLiked = queryClient.getQueryData<boolean>(['feedChatLikes', chat_id, session?.user.id]);

      // Optimistically update
      queryClient.setQueryData(['feedChatLikes', chat_id], (prev: number = 0) => prev + 1);
      queryClient.setQueryData(['feedChatLikes', chat_id, session?.user.id], true);

      return { chat_id, previousLikeCount, previousIsLiked };
    },

    onError: (err, _variables, context) => {
      if (!context) return;
      queryClient.setQueryData(['feedChatLikes', context.chat_id], context.previousLikeCount);
      queryClient.setQueryData(['feedChatLikes', context.chat_id, session?.user.id], context.previousIsLiked);
    },

    onSettled: (_, __, { chat_id }) => {
      queryClient.invalidateQueries({ queryKey: ['feedChatLikes', chat_id] });
      queryClient.invalidateQueries({ queryKey: ['feedChatLikes', chat_id, session?.user.id] });
    },
  });
}

export function useUnLikeFeedChat() {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ chat_id }: { chat_id: string }) => {
      const { data, error } = await supabase.from('feed_chat_likes')
        .delete()
        .eq('chat_id', chat_id)
        .eq('user_id', session?.user.id ?? 'unknown');

      if (error) throw new Error(error.message);
      return data;
    },

    onMutate: async ({ chat_id }) => {
      await queryClient.cancelQueries({ queryKey: ['feedChatLikes', chat_id] });

      const previousLikeCount = queryClient.getQueryData<number>(['feedChatLikes', chat_id]);
      const previousIsLiked = queryClient.getQueryData<boolean>(['feedChatLikes', chat_id, session?.user.id]);

      queryClient.setQueryData(['feedChatLikes', chat_id], (prev: number = 0) => Math.max(0, prev - 1));
      queryClient.setQueryData(['feedChatLikes', chat_id, session?.user.id], false);

      return { chat_id, previousLikeCount, previousIsLiked };
    },

    onError: (err, _variables, context) => {
      if (!context) return;
      queryClient.setQueryData(['feedChatLikes', context.chat_id], context.previousLikeCount);
      queryClient.setQueryData(['feedChatLikes', context.chat_id, session?.user.id], context.previousIsLiked);
    },

    onSettled: (_, __, { chat_id }) => {
      queryClient.invalidateQueries({ queryKey: ['feedChatLikes', chat_id] });
      queryClient.invalidateQueries({ queryKey: ['feedChatLikes', chat_id, session?.user.id] });
    },
  });
}


export function useGetFeedChatLikes(chat_id : string){
    const {session} = useAuth();

    return useQuery({
        queryKey: ['feedChatLikes', chat_id],
        queryFn: async () => {
            const {count, error} = await supabase.from('feed_chat_likes').select('*', {count: 'exact', head: true}).eq('chat_id', chat_id)
            if(error) console.error(error.message);
            return count ?? 0;
        }
    })
}

export function useGetIsLiked(chat_id : string){
    const {session} = useAuth();

    return useQuery({
        queryKey: ['feedChatLikes', chat_id, session?.user.id],
        queryFn: async () => {
            const {data, error} = await supabase.from('feed_chat_likes').select('*').eq('chat_id', chat_id).eq('user_id', session?.user.id ?? 'unknown');
            if(error) console.error(error.message);

            return (data?.length ?? 0) > 0;

        }
    })
}

