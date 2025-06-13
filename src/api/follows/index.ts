import { View, Text } from 'react-native'
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/AuthProvider'

export default function useFollowUser() {
    const {session} = useAuth();
    const queryClient = useQueryClient();
    if(!session) throw new Error("No session found");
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
    async onSuccess(_data, variables) {
        const queryKey = ['follows', session.user.id, variables.following_id];
        queryClient.cancelQueries({ queryKey });
        queryClient.setQueryData(queryKey, () => null);
        await queryClient.invalidateQueries({ queryKey,exact: true });
        await queryClient.invalidateQueries({predicate: (query) => {
            return ['followinglist', 'followerlist'].includes(String(query.queryKey[0]));
        }});

    }
  })
}
export function useUnFollowUser() {
    const {session} = useAuth();
    const queryClient = useQueryClient();
    if(!session) throw new Error("No session found");
    const follower_id = session.user.id;
  return useMutation({
    mutationFn: async ({following_id} : {following_id : string}) => {
        const {data, error} = await supabase
            .from('follows')
            .delete()
            .eq('follower_id', follower_id)
            .eq('following_id', following_id);

        if(error) throw new Error(error.message);
        return data;
    },
    async onSuccess(_data, variables) {
        const queryKey = ['follows', session.user.id, variables.following_id];
        queryClient.cancelQueries({ queryKey });
        queryClient.setQueryData(queryKey, () => null);
        await queryClient.invalidateQueries({ queryKey, exact: true });
        await queryClient.invalidateQueries({predicate: (query) => {
            return ['followinglist', 'followerlist'].includes(String(query.queryKey[0]));
        }});
        // await queryClient.invalidateQueries({queryKey: ['followinglist', session.user.id]});
    }
  })
}
export const useGetFollowing = (userId : string) => {
    const {session} = useAuth();
    if(!session?.user) throw new Error("No user on this session!");
    return useQuery({
        queryKey:['follows', session.user.id, userId],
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
export const useGetFollowerList = () => {
    const {session} = useAuth();
   
    return useQuery({
        queryKey:['followerlist', session?.user.id],
        queryFn: async () => {
             if(!session?.user) return null;
            const {data, error} = await supabase
                .from('follows')
                .select('*')
                .eq('following_id', session.user.id);
            if(error) throw new Error(error.message);

            return data;
        },
    })
}
export const useGetFollowingList = () => {
    const {session} = useAuth();
   
    return useQuery({
        queryKey:['followinglist', session?.user.id],
        queryFn: async () => {
             if(!session?.user) return null;
            const {data, error} = await supabase
                .from('follows')
                .select('*')
                .eq('follower_id', session.user.id);
            if(error) throw new Error(error.message);

            return data;
        },
    })
}