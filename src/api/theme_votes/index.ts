import { getCurrentTheme } from "@/constants/weeklyThemes";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export default function useVoteTheme(){
    const {session} = useAuth();
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({theme_id} : {theme_id:string}) => {
            const {data, error} = await supabase.rpc('increment_vote_count', {
                themeid: theme_id,
            });

            if(error) throw new Error(error.message);
            return data;
        },
        onSuccess: async (newCount, variables) => {
            const {data, error} = await supabase.from('profiles')
            .update({
                has_voted: true
            })
            .eq('id', session?.user.id ?? '');
            
            if(error) console.error(error.message);
            
            queryClient.invalidateQueries({queryKey: ['profiles','has_voted', session?.user.id]});
            queryClient.invalidateQueries({queryKey: ['theme_votes', variables.theme_id]});
        }
    })
}
export function useGetAllVotes(){
    return useQuery({
        queryKey: ['theme_votes', 'all'],
        queryFn: async () => {
            const {data, error} = await supabase
            .from('theme_votes')
            .select('theme_id, vote_count');

            if(error) {
                console.error(error.message);
                throw new Error(error.message);
            }
            
            // Convert to object for easier access
            const voteCounts = data?.reduce((acc, item) => {
                acc[item.theme_id] = item.vote_count;
                return acc;
            }, {} as Record<string, number>) || {};
            
            return voteCounts;
        },
        staleTime: 1000 * 30, // Cache for 30 seconds
    })
}