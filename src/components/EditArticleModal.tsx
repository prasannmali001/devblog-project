import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Edit,
  BookOpen,
  Tag,
  AlertCircle,
  Loader2,
  Sparkles,
  Clock,
  Trash2,
} from 'lucide-react';
import { Article } from '../data/articles';
import { supabase, isSupabaseConfigured, CATEGORY_META } from '../lib/supabase';
import { CoverImagePicker } from './CoverImagePicker';
import { MarkdownToolbar } from './MarkdownToolbar';
import { InsertImageModal } from './InsertImageModal';

interface EditArticleModalProps {
  article: Article | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedArticle: Article) => void;
  onDelete?: (articleId: string) => void;
  onShowToast: (message: string) => void;
  onOpenLightbox?: (url: string, title?: string) => void;
}

export const EditArticleModal: React.FC<EditArticleModalProps> = ({
  article,
  isOpen,
  onClose,
  onSave,
  onDelete,
  onShowToast,
  onOpenLightbox,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Article['category']>('Web');
  const [coverImage, setCoverImage] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isInsertImageOpen, setIsInsertImageOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Initialize form fields when modal opens or target article changes
  useEffect(() => {
    if (article && isOpen) {
      setTitle(article.title || '');
      setCategory(article.category || 'Web');
      setCoverImage(article.cover_image || article.thumbnail || '');
      setExcerpt(article.excerpt || '');
      setContent(article.content || article.excerpt || '');
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [article, isOpen]);

  // Compute word count and reading time dynamically
  const computedMetrics = useMemo(() => {
    const combinedText = `${title} ${excerpt} ${content}`;
    const words = combinedText.trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return {
      wordCount: words,
      readingTime: `${minutes} min read`,
    };
  }, [title, excerpt, content]);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isInsertImageOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isInsertImageOpen, onClose]);

  if (!isOpen || !article) return null;

  const handleInsertImageMarkdown = (markdownString: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setContent((prev) => prev + markdownString);
      return;
    }

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const newContent = content.substring(0, start) + markdownString + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      const newCursor = start + markdownString.length;
      textarea.setSelectionRange(newCursor, newCursor);
    }, 0);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !excerpt.trim()) {
      setErrorMessage('Please fill in both the Title and Short Description.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const calculatedReadTime = computedMetrics.readingTime;
    const catMeta = CATEGORY_META[category] || CATEGORY_META.Web;
    const finalCover = coverImage.trim() || catMeta.thumbnail;
    const finalContent = content.trim() || excerpt.trim();

    const updatedArticle: Article = {
      ...article,
      title: title.trim(),
      category,
      tag: catMeta.defaultTag,
      readTime: calculatedReadTime,
      excerpt: excerpt.trim(),
      content: finalContent,
      cover_image: finalCover,
      thumbnail: finalCover,
    };

    // 1. Supabase database update if configured
    if (isSupabaseConfigured && !article.id.startsWith('article-') && !['1', '2', '3', '4', '5', '6'].includes(article.id)) {
      try {
        const { error } = await supabase
          .from('articles')
          .update({
            title: title.trim(),
            category,
            reading_time: calculatedReadTime,
            excerpt: excerpt.trim(),
            content: finalContent,
            cover_image: finalCover,
          })
          .eq('id', article.id);

        if (error) {
          console.warn('Supabase article update error:', error);
          // If RLS blocked or error, notify but update local state
          onShowToast(`Notice: Database sync had an issue (${error.message}). Saved locally.`);
        }
      } catch (err: any) {
        console.warn('Supabase update catch:', err);
      }
    }

    onSave(updatedArticle);
    setIsSubmitting(false);
    onShowToast('Article updated successfully!');
    onClose();
  };

  const handleDelete = () => {
    if (!onDelete) return;
    if (window.confirm(`Are you sure you want to delete "${article.title}"? This cannot be undone.`)) {
      onDelete(article.id);
      onShowToast('Article deleted');
      onClose();
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      >
        <div
          className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col relative animate-slide-up"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                <Edit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Edit Article
                </h3>
                <p className="text-xs text-slate-500">
                  Update content, change cover image, or embed media.
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Form Body */}
          <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto flex-1">
            {/* Error Notice */}
            {errorMessage && (
              <div className="flex items-start gap-2.5 p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <div className="flex-1">{errorMessage}</div>
              </div>
            )}

            {/* Article Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Article Title <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <BookOpen className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Architecting Scalable Microservices with FastAPI and Celery"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                />
              </div>
            </div>

            {/* Category selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Tag className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Article['category'])}
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition cursor-pointer font-medium"
                >
                  <option value="Web">Web Development</option>
                  <option value="Python">Python & Backend</option>
                  <option value="AI/ML">AI & Machine Learning</option>
                </select>
              </div>
            </div>

            {/* Cover Image Manager Component */}
            <CoverImagePicker
              coverImage={coverImage}
              onChange={setCoverImage}
              category={category}
              onShowNotification={onShowToast}
              onOpenLightbox={onOpenLightbox}
            />

            {/* Short Excerpt / Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Short Description / Excerpt <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="A concise summary displayed on cards..."
                className="w-full p-3 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition resize-none"
              />
            </div>

            {/* Full Article Content Body with Markdown Toolbar */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Full Article Content
                </label>
                <div className="inline-flex items-center gap-1.5 text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md font-medium border border-blue-200/60">
                  <Clock className="w-3 h-3 text-blue-600" />
                  <span>{computedMetrics.readingTime} ({computedMetrics.wordCount} words)</span>
                </div>
              </div>

              {/* Formatting Toolbar */}
              <MarkdownToolbar
                textareaRef={textareaRef}
                content={content}
                setContent={setContent}
                onOpenInsertImage={() => setIsInsertImageOpen(true)}
              />

              <textarea
                ref={textareaRef}
                rows={9}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your in-depth guide, markdown, or insert diagrams..."
                className="w-full p-3 font-mono text-xs sm:text-sm bg-slate-50 border border-t-0 border-slate-300 rounded-b-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
              />
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 flex items-center justify-between gap-3 border-t border-slate-200">
              {onDelete ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Article</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Inline Image Inserter Modal */}
      <InsertImageModal
        isOpen={isInsertImageOpen}
        onClose={() => setIsInsertImageOpen(false)}
        onInsertImage={handleInsertImageMarkdown}
        showToast={onShowToast}
      />
    </>
  );
};
