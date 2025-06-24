import { View, Text } from 'react-native'
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/AuthProvider'
import { Tables } from '@/types/database.types'
type Post = Tables<'posts'>;
type Profile = {
    username: string,
    avatar_url: string | null,
}
type PostWithProfile = Post & { profiles: Profile };
// export default function useGetPostsByUser() {
//     const {session} = useAuth();
//     const queryClient = useQueryClient();
//     if(!session) throw new Error("No session found");
//   return useMutation({
//     mutationFn: async ({post_id} : {post_id : string}) => {
//         const {data, error} = await supabase
//             .from('saved')
//             .insert({
//                 user_id: session.user.id,
//                 post_id
//             });
//         if(error) throw new Error(error.message);

//         return data;
//     },
//     async onSuccess(_data, variables) {
//         const queryKey = ['saved', session.user.id];
//         queryClient.cancelQueries({ queryKey });
//         queryClient.setQueryData(queryKey, () => null);
//         await queryClient.invalidateQueries({ queryKey,exact: true });
//         await queryClient.invalidateQueries({predicate: (query) => {
//             return ['saved'].includes(String(query.queryKey[0]));
//         }});

//     }
//   })
// }


export const useGetPostsByUser = (userId: string) => {
    const {session} = useAuth();
    if(!session?.user) throw new Error("No user on this session!");
    return useQuery<Post[]>({
        queryKey:['posts', userId],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('posts')
                .select('*, profiles(username, avatar_url)')
                .eq('user_id', userId)
                .order('created_at', {ascending: false});
            if(error) throw new Error(error.message);

            return data;
        },
    })
}
export const useGetPostById = (postId: string) => {
    const {session} = useAuth();
    if(!session?.user) throw new Error("No user on this session!");
    return useQuery<PostWithProfile>({
        queryKey:['posts', postId],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('posts')
                .select('*, profiles(username, avatar_url)')
                .eq('id', postId)
                .single();
            if(error) throw new Error(error.message);

            return data;
        },
    })
}