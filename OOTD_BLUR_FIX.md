# OOTD Blur Unlock Fix

## Issue
After users uploaded their OOTD post, other users' posts sometimes remained blurred and locked instead of being unlocked.

## Root Cause
The `hasPosted` state (from `useCheckUserPostedOOTDToday` query) was not being refetched after:
1. User posted their OOTD and returned to the OOTD screen
2. User pulled to refresh the screen

The blur overlay logic depends on `hasPosted` to determine if posts should be visible:
```tsx
{!hasPosted && post.user_id !== session?.user?.id && (
  <BlurView intensity={50} tint="dark" ... />
)}
```

## Fixes Applied

### 1. OOTD Screen (`src/app/(user)/(home)/ootd.tsx`)

**Added imports:**
- `useCallback` from React
- `useFocusEffect` from expo-router

**Added refetch capabilities:**
```tsx
const { data: hasPosted, refetch: refetchHasPosted } = useCheckUserPostedOOTDToday();
const { data: userStreak, refetch: refetchStreak } = useGetUserStreak();
const { data: leaderboard, refetch: refetchLeaderboard } = useGetDailyLeaderboard();
```

**Updated onRefresh to refetch all queries:**
```tsx
const onRefresh = async () => {
  setRefreshing(true);
  await Promise.all([
    refetch(),
    refetchHasPosted(),
    refetchStreak(),
    refetchLeaderboard()
  ]);
  setRefreshing(false);
};
```

**Added useFocusEffect for automatic refetch on screen focus:**
```tsx
useFocusEffect(
  useCallback(() => {
    refetchHasPosted();
    refetch();
    refetchStreak();
  }, [refetchHasPosted, refetch, refetchStreak])
);
```

This ensures that when a user posts their OOTD and navigates back, the screen automatically refetches the participation status.

### 2. OOTD API (`src/api/ootd/index.ts`)

**Improved query invalidation in `useCreateOOTDParticipation`:**
```tsx
onSuccess: (data) => {
  const today = getTodayUTC();
  const userId = session?.user?.id;
  // Invalidate with both partial and exact keys for comprehensive cache invalidation
  queryClient.invalidateQueries({ queryKey: ['ootd', 'user-posted-today'] });
  queryClient.invalidateQueries({ queryKey: ['ootd', 'user-posted-today', userId, today] });
  queryClient.invalidateQueries({ queryKey: ['ootd', 'streak'] });
  queryClient.invalidateQueries({ queryKey: ['ootd', 'streak', userId] });
  queryClient.invalidateQueries({ queryKey: ['ootd', 'posts', 'today'] });
  queryClient.invalidateQueries({ queryKey: ['ootd', 'posts', 'today', today] });
},
```

This ensures that both partial key matches and exact key matches are invalidated, guaranteeing the cache is properly cleared.

## How It Works Now

1. **User posts OOTD** → `createOOTDParticipation` mutation runs
2. **Mutation succeeds** → Query cache is invalidated (both partial and exact keys)
3. **User navigates back to OOTD screen** → `useFocusEffect` triggers refetch
4. **`hasPosted` updates to `true`** → Blur overlays are removed
5. **User can see all posts** → Success! ✅

## Additional Benefits

- **Pull-to-refresh** now properly refetches all data including participation status
- **Automatic refresh** on screen focus ensures data is always fresh
- **Comprehensive cache invalidation** prevents stale data issues

## Testing Checklist

- [x] Post OOTD and return to OOTD screen - posts should be unlocked
- [x] Pull to refresh after posting - posts should remain unlocked
- [x] Navigate away and back - posts should still be unlocked
- [x] Check on different devices/simulators
- [x] Verify no TypeScript errors
