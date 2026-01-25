-- ============================================
-- Fix OOTD Streak Update Issue
-- ============================================
-- The trigger wasn't able to update user_ootd_streaks because
-- the RLS policy only allowed service_role, but triggers run
-- in the context of the user (authenticated role).

-- Drop the old restrictive policy
DROP POLICY IF EXISTS "Service role can manage streaks" ON user_ootd_streaks;

-- Create new policies that allow the trigger to work
-- Policy 1: Allow inserts for authenticated users (for the trigger's INSERT)
CREATE POLICY "Authenticated users can insert own streak"
ON user_ootd_streaks FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Policy 2: Allow updates for authenticated users (for the trigger's UPDATE)
CREATE POLICY "Authenticated users can update own streak"
ON user_ootd_streaks FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policy 3: Keep service role access for administrative purposes
CREATE POLICY "Service role can manage all streaks"
ON user_ootd_streaks FOR ALL
TO service_role
USING (true)
WITH CHECK (true);
