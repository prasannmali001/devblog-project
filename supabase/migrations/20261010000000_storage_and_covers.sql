-- =====================================================================
-- DevBlog (Project 5) Supabase Storage & Media Policy Setup
-- Bucket: 'article-media' (Public storage for covers & inline images)
-- =====================================================================

-- 1. Create public storage bucket for article media (covers & in-article images)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('article-media', 'article-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Drop existing policies if already defined to avoid duplicate policy error
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload media" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own media" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own media" ON storage.objects;

-- 3. Allow public read access to view article media
CREATE POLICY "Public Access" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'article-media');

-- 4. Allow authenticated users to upload media
CREATE POLICY "Authenticated users can upload media" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'article-media' 
  AND auth.role() = 'authenticated'
);

-- 5. Allow users to update their own uploaded media
CREATE POLICY "Users can update their own media"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'article-media'
  AND auth.uid() = owner
);

-- 6. Allow users to delete their own uploaded media
CREATE POLICY "Users can delete their own media"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'article-media'
  AND auth.uid() = owner
);
