import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { Tables } from '@/types/types';

export const useAddFriend = () => {
  const {session} = useAuth();
    return useMutation({
        mutationFn: async ({userId} : {userId : string}) => {
            if(!session?.user) return null; 
        const { data, error } = await supabase.from('close-friends').insert({friend_id: userId, user_id: session.user.id});
        if (error) {
            throw new Error(error.message);
        }
        return data;
        },
    onError: (error) => {
        console.error(error.message);
    },
  });
};
export const useRemoveFriend = () => {
  const {session} = useAuth();
    return useMutation({
        mutationFn: async ({userId} : {userId : string}) => {
            if(!session?.user) return null; 
        const { data, error } = await supabase.from('close-friends').delete()
        .eq('user_id', session?.user.id ?? '')
        .eq('friend_id', userId);
        if (error) {
            throw new Error(error.message);
        }
        return data;
        },
    onError: (error) => {
        console.error(error.message);
    },
  });
};

export const useGetCloseFriends = () => {
    const {session} = useAuth();
    return useQuery({
        queryKey:['close-friends', session?.user.id],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('close-friends')
                .select('*')
                .eq('user_id', session?.user.id ?? '');
            if(error) throw new Error(error.message);

            return data;
        },
        enabled:!!session?.user.id
        
    })
}

export const useGetIsFriend = (userId: string) => {
    const {session} = useAuth();
    return useQuery({
        queryKey:['close-friends', session?.user.id, userId],
        queryFn: async () => {
            const {data, error} = await supabase.from('close-friends').select('*')
            .eq('user_id', session?.user.id ?? '')
            .eq('friend_id', userId)
            .single();
            if(error) throw new Error(error.message);

            return data;
        },
        enabled: !!session?.user.id
        
    })
}