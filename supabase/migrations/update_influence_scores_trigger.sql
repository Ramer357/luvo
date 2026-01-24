-- ============================================
-- Real-time Influence Score Updates
-- ============================================
-- This migration creates a function and triggers to automatically
-- update influence scores when posts, likes, or follows change

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS update_user_influence_score CASCADE;

-- Function to calculate and update influence score for a user
CREATE OR REPLACE FUNCTION update_user_influence_score(user_id_param UUID)
RETURNS void AS $$
DECLARE
  total_likes_count INT;
  post_count INT;
  follower_count INT;
  base_engagement FLOAT;
  post_consistency FLOAT;
  reach_factor FLOAT;
  engagement_rate FLOAT;
  engagement_bonus FLOAT;
  final_score FLOAT;
BEGIN
  -- Get total likes across all user's posts
  SELECT COALESCE(SUM(likes_count), 0)
  INTO total_likes_count
  FROM posts
  WHERE user_id = user_id_param;

  -- Get post count
  SELECT COUNT(*)
  INTO post_count
  FROM posts
  WHERE user_id = user_id_param;

  -- Get follower count
  SELECT COUNT(*)
  INTO follower_count
  FROM follows
  WHERE following_id = user_id_param;

  -- Calculate influence score using the same formula as frontend
  base_engagement := SQRT(total_likes_count);
  post_consistency := LOG(10, post_count + 1);
  reach_factor := LOG(10, follower_count + 10);
  
  -- Calculate engagement rate
  IF follower_count > 0 AND post_count > 0 THEN
    engagement_rate := (total_likes_count::FLOAT / post_count::FLOAT) / follower_count::FLOAT;
  ELSIF post_count > 0 THEN
    engagement_rate := (total_likes_count::FLOAT / post_count::FLOAT) / 10.0;
  ELSE
    engagement_rate := 0;
  END IF;
  
  -- Cap engagement bonus at 100
  engagement_bonus := LEAST(engagement_rate * 50, 100);
  
  -- Calculate final score
  final_score := (base_engagement * post_consistency * reach_factor) + engagement_bonus;

  -- Update the profile
  UPDATE profiles
  SET influence_score = ROUND(final_score::NUMERIC, 2)
  WHERE id = user_id_param;

  RAISE NOTICE 'Updated influence score for user % to %', user_id_param, final_score;
END;
$$ LANGUAGE plpgsql;


-- ============================================
-- Trigger function for posts changes
-- ============================================
CREATE OR REPLACE FUNCTION trigger_update_influence_on_post()
RETURNS TRIGGER AS $$
BEGIN
  -- Update influence score for the post owner
  IF TG_OP = 'DELETE' THEN
    PERFORM update_user_influence_score(OLD.user_id);
  ELSE
    PERFORM update_user_influence_score(NEW.user_id);
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;


-- ============================================
-- Trigger function for likes changes
-- ============================================
CREATE OR REPLACE FUNCTION trigger_update_influence_on_like()
RETURNS TRIGGER AS $$
DECLARE
  post_owner_id UUID;
BEGIN
  -- Get the post owner
  IF TG_OP = 'DELETE' THEN
    SELECT user_id INTO post_owner_id FROM posts WHERE id = OLD.post_id;
  ELSE
    SELECT user_id INTO post_owner_id FROM posts WHERE id = NEW.post_id;
  END IF;
  
  -- Update influence score for the post owner
  IF post_owner_id IS NOT NULL THEN
    PERFORM update_user_influence_score(post_owner_id);
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;


-- ============================================
-- Trigger function for follows changes
-- ============================================
CREATE OR REPLACE FUNCTION trigger_update_influence_on_follow()
RETURNS TRIGGER AS $$
BEGIN
  -- Update influence score for the user being followed
  IF TG_OP = 'DELETE' THEN
    PERFORM update_user_influence_score(OLD.following_id);
  ELSE
    PERFORM update_user_influence_score(NEW.following_id);
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;


-- ============================================
-- Create triggers
-- ============================================

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_influence_on_post_change ON posts;
DROP TRIGGER IF EXISTS update_influence_on_like_change ON likes;
DROP TRIGGER IF EXISTS update_influence_on_follow_change ON follows;

-- Trigger on posts table (INSERT, UPDATE, DELETE)
CREATE TRIGGER update_influence_on_post_change
AFTER INSERT OR UPDATE OF likes_count OR DELETE ON posts
FOR EACH ROW
EXECUTE FUNCTION trigger_update_influence_on_post();

-- Trigger on likes table (INSERT, DELETE)
CREATE TRIGGER update_influence_on_like_change
AFTER INSERT OR DELETE ON likes
FOR EACH ROW
EXECUTE FUNCTION trigger_update_influence_on_like();

-- Trigger on follows table (INSERT, DELETE)
CREATE TRIGGER update_influence_on_follow_change
AFTER INSERT OR DELETE ON follows
FOR EACH ROW
EXECUTE FUNCTION trigger_update_influence_on_follow();


-- ============================================
-- Optional: Batch update all existing scores
-- ============================================
-- Uncomment the following to recalculate all scores immediately:

-- DO $$
-- DECLARE
--   user_record RECORD;
-- BEGIN
--   FOR user_record IN SELECT id FROM profiles LOOP
--     PERFORM update_user_influence_score(user_record.id);
--   END LOOP;
-- END $$;


-- ============================================
-- Migration Complete!
-- ============================================
-- Influence scores will now update automatically when:
-- 1. A post is created, updated, or deleted
-- 2. A like is added or removed
-- 3. A user is followed or unfollowed
