import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export interface StyleData {
  style: string;
  count: number;
  percentage: number;
  emoji: string;
  color: string;
}

export interface FashionDNAData {
  id?: string;
  user_id: string;
  style_data: StyleData[];
  total_posts: number;
  dominant_style: string | null;
  dominant_percentage: number | null;
  analysis_date: string;
}

// Get user's fashion DNA
export const useGetFashionDNA = (userId: string) => {
  return useQuery({
    queryKey: ['fashion-dna', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fashion_dna')
        .select('*')
        .eq('user_id', userId)
        .order('analysis_date', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      return data as FashionDNAData | null;
    },
    enabled: !!userId,
  });
};

// Get fashion DNA history
export const useGetFashionDNAHistory = (userId: string) => {
  return useQuery({
    queryKey: ['fashion-dna-history', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fashion_dna')
        .select('*')
        .eq('user_id', userId)
        .order('analysis_date', { ascending: false });

      if (error) {
        throw error;
      }

      return data as unknown as FashionDNAData[];
    },
    enabled: !!userId,
  });
};

// Save fashion DNA
export const useSaveFashionDNA = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (fashionDNA: Omit<FashionDNAData, 'id' | 'analysis_date'>) => {
      // First, check if there's an existing record for today
      const today = new Date().toISOString().split('T')[0];

      const { data: existing, error: selectError } = await supabase
        .from('fashion_dna')
        .select('id')
        .eq('user_id', fashionDNA.user_id)
        .gte('analysis_date', `${today}T00:00:00.000Z`)
        .lt('analysis_date', `${today}T23:59:59.999Z`)
        .single<{ id: string }>();

      if (selectError && selectError.code !== 'PGRST116') {
        throw selectError;
      }

      if (existing && typeof existing === 'object' && 'id' in existing) {
        // Update existing record
        const { data, error } = await supabase
          .from('fashion_dna')
          .update({
            style_data: fashionDNA.style_data,
            total_posts: fashionDNA.total_posts,
            dominant_style: fashionDNA.dominant_style,
            dominant_percentage: fashionDNA.dominant_percentage,
          } as FashionDNAData)
          .eq('id', existing.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Insert new record
        const { data, error } = await supabase
          .from('fashion_dna')
          .insert([fashionDNA])
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['fashion-dna', variables.user_id] });
      queryClient.invalidateQueries({ queryKey: ['fashion-dna-history', variables.user_id] });
    },
  });
};

// Compare fashion DNA with another user
export const useCompareFashionDNA = () => {
  return useMutation({
    mutationFn: async ({ userId1, userId2 }: { userId1: string; userId2: string }) => {
      const { data, error } = await supabase
        .from('fashion_dna')
        .select('*')
        .in('user_id', [userId1, userId2])
        .order('analysis_date', { ascending: false });

      if (error) throw error;

      // Get the latest DNA for each user
      const dnaData = data as unknown as FashionDNAData[];
      const user1DNA = dnaData.find(d => d.user_id === userId1);
      const user2DNA = dnaData.find(d => d.user_id === userId2);

      return { user1DNA, user2DNA };
    },
  });
};

export const calculateCompatibilityScore = (
  user1DNA: FashionDNAData | null,
  user2DNA: FashionDNAData | null
): {
  score: number;
  breakdown: {
    styleOverlap: number;
    dominantMatch: number;
    balanceCompatibility: number;
  };
  insights: string[];
} => {
  if (!user1DNA || !user2DNA) {
    return { score: 0, breakdown: { styleOverlap: 0, dominantMatch: 0, balanceCompatibility: 0 }, insights: ['No fashion DNA data available'] };
  }

  const user1Styles = user1DNA.style_data || [];
  const user2Styles = user2DNA.style_data || [];

  // 1. Style Overlap Score (40% weight)
  const user1StyleNames = user1Styles.map(s => s.style);
  const user2StyleNames = user2Styles.map(s => s.style);
  const commonStyles = user1StyleNames.filter(style => user2StyleNames.includes(style));
  const totalUniqueStyles = new Set([...user1StyleNames, ...user2StyleNames]).size;
  const styleOverlap = totalUniqueStyles > 0 ? (commonStyles.length / totalUniqueStyles) * 100 : 0;

  // 2. Dominant Style Match (35% weight)
  const user1Dominant = user1DNA.dominant_style;
  const user2Dominant = user2DNA.dominant_style;
  const dominantMatch = user1Dominant === user2Dominant ? 100 :
    commonStyles.includes(user1Dominant || '') || commonStyles.includes(user2Dominant || '') ? 50 : 0;

  // 3. Style Balance Compatibility (25% weight)
  const user1Diversity = user1Styles.length;
  const user2Diversity = user2Styles.length;
  const diversityDiff = Math.abs(user1Diversity - user2Diversity);
  const balanceCompatibility = Math.max(0, 100 - (diversityDiff * 10));

  // Calculate final score
  const finalScore = Math.round(
    (styleOverlap * 0.4) + (dominantMatch * 0.35) + (balanceCompatibility * 0.25)
  );

  // Generate insights
  const insights: string[] = [];

  if (finalScore >= 80) {
    insights.push("Perfect fashion soulmates! 💕");
    insights.push("You share amazing style chemistry");
  } else if (finalScore >= 60) {
    insights.push("Great style compatibility! ✨");
    insights.push("You'd make an excellent styling duo");
  } else if (finalScore >= 40) {
    insights.push("Interesting style contrast 🎨");
    insights.push("You could learn from each other's styles");
  } else {
    insights.push("Opposite style personalities 🌓");
    insights.push("Perfect for creating unique looks together");
  }

  if (commonStyles.length > 0) {
    insights.push(`You both love: ${commonStyles.slice(0, 3).join(', ')}`);
  }

  return {
    score: finalScore,
    breakdown: {
      styleOverlap: Math.round(styleOverlap),
      dominantMatch: Math.round(dominantMatch),
      balanceCompatibility: Math.round(balanceCompatibility),
    },
    insights,
  };
};

// Hook to get compatibility between two users
export const useGetCompatibility = (userId1: string, userId2: string) => {
  return useQuery({
    queryKey: ['compatibility', userId1, userId2],
    queryFn: async () => {
      console.log('🔍 Fetching compatibility between:', userId1, 'and', userId2);

      if (!userId1 || !userId2 || userId1 === userId2) {
        console.log('❌ Invalid user IDs for compatibility');
        return null;
      }

      // Fetch both users' fashion DNA
      const { data, error } = await supabase
        .from('fashion_dna')
        .select('*')
        .in('user_id', [userId1, userId2])
        .order('analysis_date', { ascending: false });

      if (error) {
        console.log('❌ Compatibility fetch error:', error);
        throw error;
      }

      console.log('📊 Fashion DNA data for compatibility:', data);

      // Get the latest DNA for each user
      const user1DNA = data.find(d => d.user_id === userId1);
      const user2DNA = data.find(d => d.user_id === userId2);

      console.log('👤 User 1 DNA found:', !!user1DNA);
      console.log('👤 User 2 DNA found:', !!user2DNA);

      if (!user1DNA || !user2DNA) {
        console.log('❌ Missing fashion DNA for compatibility calculation');
        return null;
      }

      // Calculate compatibility
      const compatibility = calculateCompatibilityScore(user1DNA, user2DNA);
      console.log('✅ Calculated compatibility:', compatibility);

      return compatibility;
    },
    enabled: !!userId1 && !!userId2 && userId1 !== userId2,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
  });
};

export const generateFashionDNAForUser = async (userId: string) => {
  console.log('🧬 Generating fashion DNA for user:', userId);

  // Style configuration
  const STYLE_CONFIG = {
    'Business': { emoji: '👔', color: '#3B82F6' },
    'Elegant': { emoji: '👗', color: '#EC4899' },
    'Casual': { emoji: '👟', color: '#10B981' },
    'Streetwear': { emoji: '🔥', color: '#F59E0B' },
    'Glam': { emoji: '🌟', color: '#8B5CF6' },
    'Artistic': { emoji: '🎨', color: '#EF4444' },
    'Beach': { emoji: '🏖️', color: '#06B6D4' },
    'Vintage': { emoji: '🎭', color: '#84CC16' },
    'Edgy': { emoji: '⚡', color: '#6B7280' },
    'Soft': { emoji: '🌸', color: '#F472B6' },
    'Gothic': { emoji: '🖤', color: '#1F2937' },
    'Summer': { emoji: '☀️', color: '#FBBF24' },
  };

  try {
    // Fetch all posts with their outfit styles for this user
    const { data: posts, error: postsError } = await supabase
      .from('posts')
      .select('styles')
      .eq('user_id', userId)
      .not('styles', 'is', null);

    if (postsError) {
      console.error('Error fetching posts:', postsError);
      throw postsError;
    }

    console.log('📊 Posts found for user:', posts?.length);

    // Count style occurrences
    const styleCounts: { [key: string]: number } = {};
    let totalStyles = 0;

    posts?.forEach(post => {
      let styles = post.styles;

      if (typeof styles === 'string') {
        try {
          styles = JSON.parse(styles);
        } catch (e) {
          console.warn('Failed to parse styles:', styles);
          return;
        }
      }

      if (Array.isArray(styles)) {
        styles.forEach((style: string) => {
          styleCounts[style] = (styleCounts[style] || 0) + 1;
          totalStyles++;
        });
      }
    });

    console.log('📈 Style counts:', styleCounts);

    // Convert to array with percentages
    const styleArray: StyleData[] = Object.entries(styleCounts || {})
      .map(([style, count]) => ({
        style,
        count,
        percentage: (count / totalStyles) * 100,
        emoji: STYLE_CONFIG[style as keyof typeof STYLE_CONFIG]?.emoji || '👕',
        color: STYLE_CONFIG[style as keyof typeof STYLE_CONFIG]?.color || '#666',
      }))
      .sort((a, b) => b.percentage - a.percentage);

    console.log('✨ Processed style data:', styleArray);

    if (styleArray.length === 0) {
      throw new Error('No style data found for this user');
    }

    const dominantStyle = styleArray[0];

    // Save to database
    const fashionDNAData = {
      user_id: userId,
      style_data: styleArray,
      total_posts: posts?.length || 0,
      dominant_style: dominantStyle.style,
      dominant_percentage: dominantStyle.percentage,
    };

    // Check if record exists for today
    const today = new Date().toISOString().split('T')[0];
    const { data: existing } = await supabase
      .from('fashion_dna')
      .select('id')
      .eq('user_id', userId)
      .gte('analysis_date', `${today}T00:00:00.000Z`)
      .lt('analysis_date', `${today}T23:59:59.999Z`)
      .single();

    let result;
    if (existing) {
      // Update existing record
      const { data, error } = await supabase
        .from('fashion_dna')
        .update(fashionDNAData)
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw error;
      result = data;
    } else {
      // Insert new record
      const { data, error } = await supabase
        .from('fashion_dna')
        .insert([fashionDNAData])
        .select()
        .single();

      if (error) throw error;
      result = data;
    }

    console.log('✅ Fashion DNA generated successfully:', result);
    return result;

  } catch (error) {
    console.error('❌ Error generating fashion DNA:', error);
    throw error;
  }
};