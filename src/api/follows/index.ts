import { View, Text } from 'react-native'
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/AuthProvider'

export default function useFollowUser() {
    const {session} = useAuth();
  return useMutation({
    mutationFn: async ({following_id} : {following_id : string}) => {
        const updates = {
            follower_id:session?.user.id,
            following_id
        }
        const {data, error} = await supabase
            .from('follows')
            .insert(updates);
        if(error) throw new Error(error.message);

        return data;
    },
  })
}
export const useGetFollowing = (userId : string) => {
    const {session} = useAuth();
    const queryClient = useQueryClient();
    if(!session?.user) throw new Error("No user on this session!");
    return useQuery({
        queryKey:['follows', userId],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('follows')
                .select('*')
                .eq('follower_id', session.user.id)
                .eq('following_id', userId)
                .single();
            if(error) throw new Error(error.message);

            return data;
        },
        
    })
}