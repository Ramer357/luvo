import { View, Text } from 'react-native'
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/AuthProvider'

export default function useSavePost() {
    const {session} = useAuth();
    const queryClient = useQueryClient();
    if(!session) throw new Error("No session found");
  return useMutation({
    mutationFn: async ({post_id} : {post_id : string}) => {
        const {data, error} = await supabase
            .from('saved')
            .insert({
                user_id: session.user.id,
                post_id
            });
        if(error) throw new Error(error.message);

        return data;
    },
    async onSuccess(_data, variables) {
        const queryKey = ['saved', session.user.id];
        queryClient.cancelQueries({ queryKey });
        queryClient.setQueryData(queryKey, () => null);
        await queryClient.invalidateQueries({ queryKey,exact: true });
        await queryClient.invalidateQueries({predicate: (query) => {
            return ['saved'].includes(String(query.queryKey[0]));
        }});

    }
  })
}
export function useUnSavePost() {
    const {session} = useAuth();
    const queryClient = useQueryClient();
    if(!session) throw new Error("No session found");
  return useMutation({
    mutationFn: async ({post_id} : {post_id : string}) => {
        const {data, error} = await supabase
            .from('saved')
            .delete()
            .eq('post_id', post_id)
            .eq('user_id', session.user.id);
        if(error) throw new Error(error.message);

        return data;
    },
    async onSuccess(_data, variables) {
        const queryKey = ['saved', session.user.id];
        queryClient.cancelQueries({ queryKey });
        queryClient.setQueryData(queryKey, () => null);
        await queryClient.invalidateQueries({ queryKey,exact: true });
        await queryClient.invalidateQueries({predicate: (query) => {
            return ['saved'].includes(String(query.queryKey[0]));
        }});

    }
  })
}

export const useGetSaved = () => {
    const {session} = useAuth();
    if(!session?.user) throw new Error("No user on this session!");
    return useQuery({
        queryKey:['saved', session.user.id],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('saved')
                .select('*, posts(photo_url,likes,caption, profiles(username, avatar_url))')
                .eq('user_id', session.user.id)
                .order('created_at', {ascending: false});
            if(error) throw new Error(error.message);

            return data;
        },
    })
}