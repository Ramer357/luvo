import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

export const useUpdateProfile = () => {
  const {session} = useAuth();
    return useMutation({
        mutationFn: async ({username, avatar_url, display_name, bio} : {username: string, avatar_url: string, display_name: string, bio: string}) => {
            if(!session?.user) return null; 
        const { data, error } = await supabase.from('profiles').upsert({
                id: session?.user.id,
                username,
                avatar_url,
                display_name,
                bio,
                updated_at: new Date().toDateString(),
                email: session.user.email,
        })
        if (error) {
            throw new Error(error.message);
        }
        return data;
        },
    onSuccess: () => {
        console.assert("Updated avatar url in DB");
    },
    onError: (error) => {
        console.error(error.message);
    },
  });
};

export const useGetUserById = (userId : string) => {
    // if(!session?.user) return null;
    return useQuery({
        queryKey:['profiles', userId],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();
            if(error) throw new Error(error.message);

            return data;
        },
        enabled:!!userId
        
    })
}

export const useGetUsers = () => {
    const {session} = useAuth();
    return useQuery({
        queryKey:['profiles'],
        queryFn: async () => {
            if(!session?.user) return null;
            const {data, error} = await supabase
                .from('profiles')
                .select('*');
            if(error) throw new Error(error.message);

            return data;
        },
    })
}
export const useGetHasVoted = () => {
    const {session} = useAuth();
    return useQuery({
        queryKey:['profiles', 'has_voted', session?.user.id],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('profiles')
                .select('has_voted')
                .eq('id', session?.user.id ?? '')
                .single();
            if(error) throw new Error(error.message);
            return !!data.has_voted;
        },
        enabled: !!session?.user.id
    })
}

export const useRemoveHasVoted = () => {
    const queryClient = useQueryClient();
    const {session} = useAuth();
    return useMutation({
        mutationFn: async () => {
            const {data,error} = await supabase
            .from('profiles')
            .update({has_voted: false})
            .eq('has_voted', true)
            // .eq('id', session?.user.id ?? '');
            // .neq('id', '');
            if(error) throw new Error(error.message);
            return data;
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({queryKey: ['profiles', 'has_voted',session?.user.id]});
        }
    })
}