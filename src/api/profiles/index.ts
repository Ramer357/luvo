import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

export const useUpdateProfile = () => {
  const {session} = useAuth();
  if(!session?.user) throw new Error("No user on this session!"); 
    return useMutation({
        mutationFn: async ({username, avatar_url} : {username: string, avatar_url: string}) => {
            const updates = {
                id: session?.user.id,
                username,
                avatar_url,
                updated_at: new Date(),
            }
        const { data, error } = await supabase.from('profiles').upsert(updates)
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
    }
  });
};

export const useGetUserInfo = (userId : string) => {
    const {session} = useAuth();
    const queryClient = useQueryClient();

    if(!session?.user) throw new Error("No user on this session!");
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

    if(!session?.user) throw new Error("No user on this session!");
    return useQuery({
        queryKey:['profiles'],
        queryFn: async () => {
            const {data, error} = await supabase
                .from('profiles')
                .select('*');
            if(error) throw new Error(error.message);

            return data;
        },
        
    })
}