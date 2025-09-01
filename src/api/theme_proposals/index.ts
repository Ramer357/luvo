import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { Tables } from '@/types/database.types';

type ThemeProposal = Tables<'theme_proposals'>;
type ThemeProposalWithProfile = ThemeProposal & {
  profiles: { username: string; avatar_url: string } | null;
};

export const useGetThemeProposals = (status?: 'pending' | 'approved' | 'rejected') => {
  return useQuery({
    queryKey: ['theme_proposals', status],
    queryFn: async () => {
      let query = supabase
        .from('theme_proposals')
        .select(`
          *,
          profiles!suggested_by(username, avatar_url)
        `)
        .order('created_at', { ascending: false });

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      
      if (error) throw new Error(error.message);
      return data as ThemeProposalWithProfile[];
    },
  });
};

export const useCreateThemeProposal = () => {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      name,
      description,
      emoji,
    }: {
      name: string;
      description?: string;
      emoji?: string;
    }) => {
      if (!session?.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('theme_proposals')
        .insert({
          name: name.trim(),
          description: description?.trim(),
          emoji: emoji?.trim(),
          suggested_by: session.user.id,
        })
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['theme_proposals'] });
    },
  });
};

export const useUpdateThemeProposal = () => {
  const { session } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      status,
      admin_notes,
    }: {
      id: string;
      status: 'approved' | 'rejected';
      admin_notes?: string;
    }) => {
      if (!session?.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('theme_proposals')
        .update({
          status,
          admin_notes,
          approved_by: session.user.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['theme_proposals'] });
    },
  });
};

export const useDeleteThemeProposal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('theme_proposals')
        .delete()
        .eq('id', id);

      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['theme_proposals'] });
    },
  });
};