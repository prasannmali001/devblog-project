import { supabase, isSupabaseConfigured } from './supabase';
import { Article } from '../data/articles';

export interface UploadResult {
  url: string;
  error?: string;
  isFallback?: boolean;
}

/**
 * Curated preset wallpapers for DevBlog articles, organized by category & tags.
 */
export const CURATED_PRESET_COVERS: Record<
  Article['category'] | 'General' | 'DevOps' | 'Cybersecurity',
  { label: string; url: string; tag: string }[]
> = {
  Web: [
    {
      label: 'React & Modern Frontend',
      url: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=1200&auto=format&fit=crop&q=80',
      tag: 'React',
    },
    {
      label: 'TypeScript & Code Architecture',
      url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop&q=80',
      tag: 'TypeScript',
    },
    {
      label: 'Web Standards & JavaScript',
      url: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&auto=format&fit=crop&q=80',
      tag: 'JavaScript',
    },
    {
      label: 'Next.js & Full-Stack Node',
      url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1200&auto=format&fit=crop&q=80',
      tag: 'Full Stack',
    },
    {
      label: 'UI & Design Systems',
      url: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=1200&auto=format&fit=crop&q=80',
      tag: 'UI/UX',
    },
  ],
  Python: [
    {
      label: 'Python Data & Concurrency',
      url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1200&auto=format&fit=crop&q=80',
      tag: 'AsyncIO',
    },
    {
      label: 'FastAPI & Microservices',
      url: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=1200&auto=format&fit=crop&q=80',
      tag: 'FastAPI',
    },
    {
      label: 'Backend & High-Throughput APIs',
      url: 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=1200&auto=format&fit=crop&q=80',
      tag: 'Backend',
    },
    {
      label: 'Automated Scripting & Analytics',
      url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop&q=80',
      tag: 'Data Science',
    },
  ],
  'AI/ML': [
    {
      label: 'Generative AI & LLMs',
      url: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&auto=format&fit=crop&q=80',
      tag: 'LLM & RAG',
    },
    {
      label: 'Deep Neural Networks & LoRA',
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80',
      tag: 'PyTorch',
    },
    {
      label: 'Computer Vision & Multimodal',
      url: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1200&auto=format&fit=crop&q=80',
      tag: 'Vision',
    },
    {
      label: 'Quantum Computing & Algorithms',
      url: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=1200&auto=format&fit=crop&q=80',
      tag: 'Algorithms',
    },
  ],
  DevOps: [
    {
      label: 'Cloud Infrastructure & Kubernetes',
      url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&auto=format&fit=crop&q=80',
      tag: 'Cloud',
    },
    {
      label: 'CI/CD Pipelines & Serverless',
      url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&auto=format&fit=crop&q=80',
      tag: 'DevOps',
    },
  ],
  Cybersecurity: [
    {
      label: 'Zero Trust & Cryptography',
      url: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=1200&auto=format&fit=crop&q=80',
      tag: 'Security',
    },
    {
      label: 'Network Defense & Red Teaming',
      url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=1200&auto=format&fit=crop&q=80',
      tag: 'SecOps',
    },
  ],
  General: [
    {
      label: 'Minimalist Workspace & Code',
      url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&auto=format&fit=crop&q=80',
      tag: 'Tech',
    },
    {
      label: 'Modern Dark Matrix Vibe',
      url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1200&auto=format&fit=crop&q=80',
      tag: 'Coding',
    },
  ],
};

/**
 * Converts a browser File into a base64 data URL for instant offline preview
 */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image file to Supabase Storage bucket 'article-media'
 * with fallback to Base64 data URL if storage is unavailable or not configured.
 */
export async function uploadArticleMedia(
  file: File,
  folder: 'covers' | 'inline' = 'covers'
): Promise<UploadResult> {
  // 1. Basic validation
  if (!file) {
    return { url: '', error: 'No file provided' };
  }

  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
  if (!validTypes.includes(file.type)) {
    return {
      url: '',
      error: 'Unsupported image format. Please upload PNG, JPG, WebP, GIF, or SVG.',
    };
  }

  // 10MB limit
  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      url: '',
      error: 'File is too large. Maximum image upload size is 10MB.',
    };
  }

  // 2. Attempt Supabase Storage Upload if configured
  if (isSupabaseConfigured) {
    try {
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 7);
      const filePath = `${folder}/${timestamp}_${randomStr}_${sanitizedName}`;

      const { data, error } = await supabase.storage
        .from('article-media')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) {
        console.warn('Supabase storage upload error:', error);
        // Fallback to local data URL so writer flow is never blocked
        const localDataUrl = await fileToDataUrl(file);
        return {
          url: localDataUrl,
          isFallback: true,
          error: `Storage Notice: Bucket 'article-media' not configured in Supabase (${error.message}). Saved with local data preview.`,
        };
      }

      if (data?.path) {
        const {
          data: { publicUrl },
        } = supabase.storage.from('article-media').getPublicUrl(data.path);

        return {
          url: publicUrl,
          isFallback: false,
        };
      }
    } catch (err: any) {
      console.warn('Supabase storage upload exception:', err);
      const localDataUrl = await fileToDataUrl(file);
      return {
        url: localDataUrl,
        isFallback: true,
        error: err?.message || 'Storage error. Falling back to local data URL.',
      };
    }
  }

  // 3. If Supabase is not configured or in prototype mode, use Data URL
  try {
    const localDataUrl = await fileToDataUrl(file);
    return {
      url: localDataUrl,
      isFallback: true,
    };
  } catch (err: any) {
    return {
      url: '',
      error: err?.message || 'Failed to read image file',
    };
  }
}
