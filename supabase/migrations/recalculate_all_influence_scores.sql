-- ============================================
-- Manually Recalculate All Influence Scores
-- ============================================
-- Run this to immediately update all users' influence scores

DO $$
DECLARE
  user_record RECORD;
  scores_updated INT := 0;
BEGIN
  RAISE NOTICE 'Starting influence score recalculation...';
  
  FOR user_record IN SELECT id FROM profiles LOOP
    BEGIN
      PERFORM update_user_influence_score(user_record.id);
      scores_updated := scores_updated + 1;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Failed to update score for user %: %', user_record.id, SQLERRM;
    END;
  END LOOP;
  
  RAISE NOTICE 'Updated % influence scores', scores_updated;
END $$;

-- Verify the results
SELECT 
  COUNT(*) as total_users,
  COUNT(influence_score) as users_with_scores,
  ROUND(AVG(influence_score)::NUMERIC, 2) as avg_score,
  MAX(influence_score) as max_score,
  MIN(influence_score) as min_score
FROM profiles;
