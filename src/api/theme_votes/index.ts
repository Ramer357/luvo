import { getCurrentTheme } from "@/constants/weeklyThemes";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { useMutation, useQuery } from "@tanstack/react-query";

export default function useVoteTheme(){
    const {session} = useAuth();
    return useMutation({
        mutationFn: async ({theme_id} : {theme_id:string}) => {
            const {data, error} = await supabase
            .from('theme_votes')
            .insert({
                user_id: session?.user.id ?? '',
                theme_id,
                week: Number(getCurrentTheme()[1]) + 1,
            });

            if(error) return console.error(error.message);
            return data;
        }
    })
}
export function useGetVotes(theme_id: string){
    return useQuery({
        queryKey: ['theme_votes', theme_id],
        queryFn: async () => {
            const {count, error} = await supabase
            .from('theme_votes')
            .select('*', {count: 'exact', head: true})
            .eq('theme_id', theme_id);

            if(error) return console.error(error.message);
            return count ?? 0;
        }
    })
}