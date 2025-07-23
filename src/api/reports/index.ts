import { supabase } from "@/lib/supabase";
import { useAuth } from "@/providers/AuthProvider";
import { useMutation } from "@tanstack/react-query";
export default function useReportPost(){
    const {session} = useAuth();
    return(
        useMutation({
            mutationFn: async ({reason, post_id, additional} : {reason : string, post_id : string, additional : string}) => {
                const {data, error} = await supabase
                .from('post-reports')
                .insert({
                    reporter_id: session?.user.id ?? 'Unknown',
                    post_id,
                    reason,
                    additional: additional
                })

                if(error) return console.error(error.message);
                return data;
            },
        })
    )
}