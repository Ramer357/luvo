import { View, Text } from 'react-native'
import React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

type Theme = {
    theme_id:string,
    emoji?: string | null,
}

export default function useGetCurrentTheme(){
    return useQuery({
        queryKey: ['current_weekly_theme'],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('current_weekly_theme')
                .select('*')
                .single();
            if(error) console.error("Error querying current theme: ", error);
            // console.warn("Query data from index.ts: ", data);
            return data;
        }
    })
}
// export function useSetCurrentTheme(){
//     const queryClient = useQueryClient();
//     return useMutation({
//         mutationFn: async (theme: Theme) => {
//             const {data, error} = await supabase
//                 .from('current_weekly_theme')
//                 .insert({theme_id: theme.theme_id, emoji: theme.emoji})
//                 .select();
//             if(error) console.error("Error mutating current theme: ", error);
//             console.warn("Mutation data from index.ts: ", data);
//             return data;
//         },
//         onSuccess: async () => {
//             await queryClient.invalidateQueries({queryKey: ['current_weekly_theme']});
//         }
//     })
// }
// export function useClearCurrentTheme(){
//     return useMutation({
//         mutationFn: async (current_theme : Theme) => {
//             const {error} = await supabase
//                 .from('current_weekly_theme')
//                 .delete()
//                 .eq('current_theme', current_theme.theme_id);
//             if(error) console.error("Error deleting current theme: ", error);
//         },
//     })
// }