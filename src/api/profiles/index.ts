import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

export const useUpdateProfile = () => {
  const {session} = useAuth();
    return useMutation({
        mutationFn: async ({username, avatar_url} : {username: string, avatar_url: string}) => {
            if(!session?.user) return null; 

            const updates = {

            }
        const { data, error } = await supabase.from('profiles').upsert({
                id: session?.user.id,
                username,
                avatar_url,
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
    const {session} = useAuth();

    if(!session?.user) return null;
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