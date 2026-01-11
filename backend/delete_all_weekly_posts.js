import fetch from 'node-fetch';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { fetch });

function parseBucketAndPath(urlOrPath) {
  const m = String(urlOrPath).match(/\/storage\/v1\/object\/public\/([^\/]+)\/(.+)$/);
  if (m) return { bucket: m[1], path: decodeURIComponent(m[2]) };
  if (!urlOrPath) return null;
  // fallback: assume 'images' bucket
  return { bucket: 'images', path: urlOrPath };
}

async function main() {
  // Fetch all weekly-theme posts
  const { data: posts, error: fetchErr } = await supabase
    .from('posts')
    .select('id, photo_url, product_image')
    .eq('is_weekly_theme', true);

  if (fetchErr) {
    console.error('Failed fetching weekly posts:', fetchErr);
    process.exit(1);
  }
  if (!posts || posts.length === 0) {
    console.log('No weekly-theme posts found.');
    return;
  }

  for (const p of posts) {
    try {
      const toDelete = [];
      if (p.photo_url) {
        const parsed = parseBucketAndPath(p.photo_url);
        if (parsed) toDelete.push(parsed);
      }
      if (p.product_image) {
        const parsed = parseBucketAndPath(p.product_image);
        if (parsed) toDelete.push(parsed);
      }

      // Delete media first (best-effort)
      for (const file of toDelete) {
        try {
          const { error: delErr } = await supabase.storage.from(file.bucket).remove([file.path]);
          if (delErr) console.warn(`Failed to delete ${file.bucket}/${file.path}:`, delErr.message || delErr);
          else console.log(`Deleted storage: ${file.bucket}/${file.path}`);
        } catch (e) {
          console.error('Storage deletion error:', e);
        }
      }

      // Then delete the post row
      const { error: postErr } = await supabase.from('posts').delete().eq('id', p.id);
      if (postErr) console.error(`Failed to delete post ${p.id}:`, postErr);
      else console.log(`Deleted post ${p.id}`);
    } catch (e) {
      console.error('Error processing post:', p.id, e);
    }
  }
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });

export default main;