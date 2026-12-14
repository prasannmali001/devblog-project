import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Clock,
  Eye,
  UserPlus,
  UserCheck,
  CornerDownRight,
  Edit2,
  Trash2,
  Send,
  Check,
  Copy,
  ShieldCheck,
  Edit3,
  ZoomIn,
} from 'lucide-react';
import { Article } from '../data/articles';
import { CommentItem, UserProfile } from '../data/mockSocialData';
import { ImageLightboxModal } from './ImageLightboxModal';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface ArticleModalProps {
  article: Article | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenProfile: (usernameOrId: string) => void;
  onOpenAuth: () => void;
  onOpenEditArticle?: (article: Article) => void;
  onDeleteArticle?: (articleId: string, skipRemote?: boolean) => void;
  currentUser?: SupabaseUser | null;
  currentProfile: UserProfile;
  isLiked: boolean;
  isBookmarked: boolean;
  isFollowingAuthor: boolean;
  onToggleLike: (articleId: string) => void;
  onToggleBookmark: (articleId: string) => void;
  onToggleFollow: (authorId: string, authorName?: string) => void;
  comments: CommentItem[];
  onAddComment: (articleId: string, content: string, parentId?: string | null) => void;
  onEditComment: (articleId: string, commentId: string, newContent: string) => void;
  onDeleteComment: (articleId: string, commentId: string) => void;
  showToast: (msg: string) => void;
  isAuthenticated: boolean;
}

export const ArticleModal: React.FC<ArticleModalProps> = ({
  article,
  isOpen,
  onClose,
  onOpenProfile,
  onOpenAuth,
  onOpenEditArticle,
  onDeleteArticle,
  currentUser,
  currentProfile,
  isLiked,
  isBookmarked,
  isFollowingAuthor,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  comments,
  onAddComment,
  onEditComment,
  onDeleteComment,
  showToast,
  isAuthenticated,
}) => {
  const [newCommentText, setNewCommentText] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [copiedCodeIndex, setCopiedCodeIndex] = useState<number | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; alt?: string; title?: string } | null>(null);
  const [coverError, setCoverError] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const commentsSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCoverError(false);
    setIsDeleting(false);
  }, [article?.id, article?.cover_image, article?.thumbnail, isOpen]);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !lightboxImage) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, lightboxImage, onClose]);

  if (!isOpen || !article) return null;

  const authorId = article.author_id || article.author.id || article.author.name;
  const isOwnArticle = Boolean(
    isAuthenticated &&
      (currentUser?.id
        ? currentUser.id === article.author_id
        : article.author_id === currentProfile.id || article.author.id === currentProfile.id)
  );

  const handleDeleteArticle = async () => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${article.title}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      if (isSupabaseConfigured && !article.id.startsWith('article-')) {
        const { error } = await supabase
          .from('articles')
          .delete()
          .eq('id', article.id);

        if (error) {
          showToast(`Failed to delete article: ${error.message}`);
          setIsDeleting(false);
          return;
        }
      }

      if (onDeleteArticle) {
        onDeleteArticle(article.id, true);
      }
      onClose();
      showToast('Article deleted successfully!');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete article.');
    } finally {
      setIsDeleting(false);
    }
  };

  const totalCommentsCount = comments.reduce(
    (total, c) => total + 1 + (c.replies ? c.replies.length : 0),
    0
  );

  const handleScrollToComments = () => {
    if (commentsSectionRef.current) {
      commentsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: article.title,
      text: article.excerpt,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        showToast('Shared successfully!');
        return;
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.warn('Share error:', err);
        }
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Article URL copied to clipboard!');
    } catch {
      showToast('Article URL copied!');
    }
  };

  const handlePostTopComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth();
      showToast('Please sign in to post a comment');
      return;
    }
    if (!newCommentText.trim()) return;

    onAddComment(article.id, newCommentText);
    setNewCommentText('');
    showToast('Comment posted!');
  };

  const handlePostReply = (parentId: string) => {
    if (!isAuthenticated) {
      onOpenAuth();
      showToast('Please sign in to reply');
      return;
    }
    if (!replyText.trim()) return;

    onAddComment(article.id, replyText, parentId);
    setReplyText('');
    setReplyingToId(null);
    showToast('Reply posted!');
  };

  const handleSaveEdit = (commentId: string) => {
    if (!editingText.trim()) return;
    onEditComment(article.id, commentId, editingText);
    setEditingCommentId(null);
    setEditingText('');
    showToast('Comment updated');
  };

  const handleCopyCode = (codeText: string, index: number) => {
    navigator.clipboard.writeText(codeText);
    setCopiedCodeIndex(index);
    setTimeout(() => setCopiedCodeIndex(null), 2000);
    showToast('Code snippet copied to clipboard');
  };

  // Helper to render inline markdown like bold, code, links
  const renderInlineFormattedText = (text: string): React.ReactNode => {
    // Check for inline markdown links: [text](url)
    const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
    const parts: React.ReactNode[] = [];
    let lastIdx = 0;
    let match;

    while ((match = linkRegex.exec(text)) !== null) {
      const matchStart = match.index;
      const matchEnd = match.index + match[0].length;

      if (matchStart > lastIdx) {
        parts.push(text.substring(lastIdx, matchStart));
      }

      const linkLabel = match[1];
      const linkHref = match[2];
      parts.push(
        <a
          key={`link-${matchStart}`}
          href={linkHref}
          target="_blank"
          rel="noreferrer"
          className="text-blue-600 hover:text-blue-800 underline font-medium break-all"
        >
          {linkLabel}
        </a>
      );

      lastIdx = matchEnd;
    }

    if (lastIdx < text.length) {
      parts.push(text.substring(lastIdx));
    }

    return parts.length > 0 ? parts : text;
  };

  // Render markdown-like content blocks with in-article image embedding
  const renderContentBlocks = (rawText: string) => {
    const lines = rawText.split('\n');
    const elements: React.ReactNode[] = [];
    let inCodeBlock = false;
    let codeBuffer: string[] = [];
    let codeBlockIndex = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // 1. Code blocks (```lang ... ```)
      if (line.startsWith('```')) {
        if (inCodeBlock) {
          const codeSnippet = codeBuffer.join('\n');
          const currentIndex = codeBlockIndex++;
          elements.push(
            <div
              key={`code-${i}`}
              className="my-5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 overflow-hidden shadow-md"
            >
              <div className="flex items-center justify-between px-4 py-2 bg-slate-950/80 border-b border-slate-800 text-xs text-slate-400 font-mono">
                <span>code snippet</span>
                <button
                  onClick={() => handleCopyCode(codeSnippet, currentIndex)}
                  className="inline-flex items-center gap-1.5 px-2 py-1 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition"
                >
                  {copiedCodeIndex === currentIndex ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 text-xs sm:text-sm font-mono overflow-x-auto text-emerald-300 leading-relaxed">
                <code>{codeSnippet}</code>
              </pre>
            </div>
          );
          codeBuffer = [];
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
        }
        continue;
      }

      if (inCodeBlock) {
        codeBuffer.push(line);
        continue;
      }

      // 2. In-Article Markdown Images: ![alt](url)
      const imageRegex = /!\[([^\]]*)\]\((https?:\/\/[^\s)]+|data:image\/[^\s)]+)\)/;
      const imgMatch = line.match(imageRegex);
      if (imgMatch) {
        const altText = imgMatch[1];
        const imageUrl = imgMatch[2];
        const matchIndex = imgMatch.index ?? 0;
        const textBefore = line.substring(0, matchIndex).trim();
        const textAfter = line.substring(matchIndex + imgMatch[0].length).trim();

        if (textBefore) {
          elements.push(
            <p key={`p-before-${i}`} className="text-slate-700 text-sm sm:text-base leading-relaxed my-3">
              {renderInlineFormattedText(textBefore)}
            </p>
          );
        }

        elements.push(
          <figure
            key={`img-${i}`}
            className="my-6 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50/70 shadow-sm group transition hover:border-slate-300"
          >
            <div
              onClick={() =>
                setLightboxImage({
                  url: imageUrl,
                  alt: altText || 'Article Illustration',
                  title: article.title,
                })
              }
              className="relative overflow-hidden cursor-zoom-in flex items-center justify-center bg-slate-100 max-h-[520px]"
            >
              <img
                src={imageUrl}
                alt={altText || 'Article media'}
                className="w-full max-h-[520px] object-contain mx-auto transition duration-300 group-hover:scale-[1.01]"
                loading="lazy"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.onerror = null;
                  target.src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80';
                }}
              />
              <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900/75 hover:bg-slate-900 rounded-lg backdrop-blur-md opacity-0 group-hover:opacity-100 transition shadow-sm">
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Click to Expand</span>
              </div>
            </div>
            {altText && (
              <figcaption className="px-4 py-2.5 text-center text-xs text-slate-600 font-medium italic border-t border-slate-200 bg-white">
                {altText}
              </figcaption>
            )}
          </figure>
        );

        if (textAfter) {
          elements.push(
            <p key={`p-after-${i}`} className="text-slate-700 text-sm sm:text-base leading-relaxed my-3">
              {renderInlineFormattedText(textAfter)}
            </p>
          );
        }
        continue;
      }

      // 3. Headings
      if (line.startsWith('### ')) {
        elements.push(
          <h4
            key={`h3-${i}`}
            className="text-lg font-bold text-slate-900 mt-6 mb-2 tracking-tight"
          >
            {line.replace('### ', '')}
          </h4>
        );
      } else if (line.startsWith('## ')) {
        elements.push(
          <h3
            key={`h2-${i}`}
            className="text-xl font-bold text-slate-900 mt-8 mb-3 tracking-tight border-b border-slate-100 pb-2"
          >
            {line.replace('## ', '')}
          </h3>
        );
      } else if (line.startsWith('# ')) {
        elements.push(
          <h2
            key={`h1-${i}`}
            className="text-2xl font-bold text-slate-900 mt-8 mb-4 tracking-tight"
          >
            {line.replace('# ', '')}
          </h2>
        );
      } else if (line.startsWith('> ')) {
        // Blockquote
        elements.push(
          <blockquote
            key={`quote-${i}`}
            className="p-4 my-4 bg-blue-50/60 border-l-4 border-blue-600 rounded-r-xl text-slate-700 text-sm italic leading-relaxed"
          >
            {renderInlineFormattedText(line.replace(/^>\s+/, ''))}
          </blockquote>
        );
      } else if (line.startsWith('---') || line.startsWith('***')) {
        elements.push(<hr key={`hr-${i}`} className="my-6 border-slate-200" />);
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        elements.push(
          <li key={`li-${i}`} className="text-slate-700 text-sm sm:text-base leading-relaxed ml-5 list-disc my-1">
            {renderInlineFormattedText(line.replace(/^[-*]\s+/, ''))}
          </li>
        );
      } else if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ') || line.startsWith('4. ')) {
        elements.push(
          <li key={`oli-${i}`} className="text-slate-700 text-sm sm:text-base leading-relaxed ml-5 list-decimal my-1.5 font-medium">
            {renderInlineFormattedText(line.replace(/^\d+\.\s+/, ''))}
          </li>
        );
      } else if (line.trim().length > 0) {
        elements.push(
          <p
            key={`p-${i}`}
            className="text-slate-700 text-sm sm:text-base leading-relaxed my-3"
          >
            {renderInlineFormattedText(line)}
          </p>
        );
      }
    }

    return elements;
  };

  const coverUrl = article.cover_image || article.thumbnail;
  const hasValidCover = Boolean(coverUrl && !coverUrl.startsWith('blob:') && !coverError);

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      >
        <div
          className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col relative animate-slide-up"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Top Header Bar */}
          <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-white/95 backdrop-blur-md sticky top-0 z-30 flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 text-xs font-semibold bg-blue-50 text-blue-700 rounded-md border border-blue-200">
                {article.category}
              </span>
              <span className="text-xs font-medium text-slate-500 hidden sm:inline">
                • {article.tag}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Author Edit & Delete Buttons */}
              {isOwnArticle && (
                <>
                  {onOpenEditArticle && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenEditArticle(article);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition"
                      title="Edit article and cover image"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDeleteArticle}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-red-50 hover:text-red-600 border border-slate-200 hover:border-red-200 disabled:opacity-50 rounded-lg transition"
                    title="Delete article"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                  </button>
                </>
              )}

              <button
                onClick={handleShare}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                title="Share article"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Share</span>
              </button>

              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                aria-label="Close article"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Article Body */}
          <div className="overflow-y-auto flex-1 px-6 sm:px-10 py-8">
            {/* Cover Hero Banner with Lightbox Trigger */}
            {hasValidCover ? (
              <div
                onClick={() =>
                  setLightboxImage({
                    url: coverUrl!,
                    alt: article.title,
                    title: 'Article Cover Banner',
                  })
                }
                className="relative group w-full h-64 sm:h-80 rounded-2xl overflow-hidden mb-8 shadow-sm bg-slate-100 border border-slate-200 cursor-zoom-in"
              >
                <img
                  src={coverUrl}
                  alt={article.title}
                  onError={() => setCoverError(true)}
                  className="w-full h-full object-cover transition duration-300 group-hover:scale-102"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900/70 hover:bg-slate-900 rounded-lg backdrop-blur-md opacity-0 group-hover:opacity-100 transition shadow-sm">
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>View Full Cover</span>
                </div>
              </div>
            ) : (
              /* Fallback Gradient Header */
              <div className="w-full h-44 sm:h-52 rounded-2xl mb-8 p-6 bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 text-white flex flex-col justify-end shadow-md">
                <span className="text-xs font-bold tracking-wider uppercase text-blue-200">
                  {article.category} Publication
                </span>
                <h2 className="text-xl sm:text-2xl font-black mt-1 line-clamp-2">
                  {article.title}
                </h2>
              </div>
            )}

            {/* Article Title */}
            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4">
              {article.title}
            </h1>

            {/* Author Header & Follow Action */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4 mb-6 border-y border-slate-200">
              <div className="flex items-center gap-3.5">
                <button
                  onClick={() => {
                    onClose();
                    onOpenProfile(article.author.username || authorId);
                  }}
                  className="group flex items-center gap-3 text-left focus:outline-none"
                >
                  <img
                    src={article.author.avatar}
                    alt={article.author.name}
                    className="w-11 h-11 rounded-full object-cover border-2 border-slate-200 group-hover:border-blue-600 transition"
                  />
                  <div>
                    <div className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition">
                      {article.author.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      @{article.author.username || 'author'} • {article.author.role || 'Author'}
                    </div>
                  </div>
                </button>

                {/* Follow Button (if not own profile) */}
                {!isOwnArticle && (
                  <button
                    onClick={() => {
                      if (!isAuthenticated) {
                        onOpenAuth();
                        showToast('Please sign in to follow authors');
                        return;
                      }
                      onToggleFollow(authorId, article.author.name);
                      showToast(
                        isFollowingAuthor
                          ? `Unfollowed @${article.author.username || 'author'}`
                          : `Now following @${article.author.username || 'author'}!`
                      );
                    }}
                    className={`ml-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                      isFollowingAuthor
                        ? 'bg-slate-100 text-slate-700 hover:bg-red-50 hover:text-red-600 border border-slate-300'
                        : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                    }`}
                  >
                    {isFollowingAuthor ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Following</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Follow</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Article Metadata Pills */}
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{article.readTime}</span>
                </span>
                <span>•</span>
                <span>{article.publishedAt}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                  <span>{article.views_count || 1} views</span>
                </span>
              </div>
            </div>

            {/* Excerpt Lead Paragraph */}
            <div className="p-4 bg-slate-50 border-l-4 border-blue-600 rounded-r-xl mb-6 text-sm sm:text-base font-medium text-slate-700 italic leading-relaxed">
              "{article.excerpt}"
            </div>

            {/* Render Full Article Content Body (with in-article images) */}
            <div className="prose max-w-none text-slate-800">
              {article.content ? (
                renderContentBlocks(article.content)
              ) : (
                <p className="text-slate-700 leading-relaxed">{article.excerpt}</p>
              )}
            </div>

            {/* Author Bio Box */}
            <div className="mt-12 p-6 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={article.author.avatar}
                  alt={article.author.name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-sm"
                />
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    Written by {article.author.name}
                  </h4>
                  <p className="text-xs text-slate-600 max-w-md mt-0.5">
                    {article.author.bio ||
                      `Software engineer and technical writer contributing insights on ${article.category}.`}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  onClose();
                  onOpenProfile(article.author.username || authorId);
                }}
                className="px-4 py-2 text-xs font-semibold text-blue-600 bg-white border border-slate-300 rounded-lg hover:bg-blue-50 transition"
              >
                View Full Profile
              </button>
            </div>

            {/* --- Nested Comments Section --- */}
            <div ref={commentsSectionRef} className="mt-14 pt-8 border-t border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-blue-600" />
                  <span>Discussion ({totalCommentsCount})</span>
                </h3>
              </div>

              {/* Comment Form */}
              <form onSubmit={handlePostTopComment} className="mb-8">
                <div className="flex items-start gap-3">
                  <img
                    src={currentProfile.avatar_url}
                    alt={currentProfile.full_name}
                    className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 space-y-2">
                    <textarea
                      rows={3}
                      value={newCommentText}
                      onChange={(e) => setNewCommentText(e.target.value)}
                      placeholder={
                        isAuthenticated
                          ? 'Share your thoughts, ask a technical question, or leave feedback...'
                          : 'Sign in to join this engineering discussion...'
                      }
                      className="w-full p-3 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition resize-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Post Comment</span>
                      </button>
                    </div>
                  </div>
                </div>
              </form>

              {/* Comments List */}
              {comments.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-xl border border-slate-200">
                  <MessageCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-600">No comments yet.</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Be the first to share your thoughts on this publication!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {comments.map((comment) => {
                    const isCommentOwner =
                      isAuthenticated &&
                      (comment.user_id === currentProfile.id ||
                        comment.author.name.toLowerCase() === currentProfile.full_name.toLowerCase());
                    const canDelete = isCommentOwner || isOwnArticle;

                    return (
                      <div
                        key={comment.id}
                        className="p-4 bg-slate-50/70 border border-slate-200 rounded-xl space-y-3"
                      >
                        {/* Top-level Comment Author & Actions */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <button
                              onClick={() => {
                                onClose();
                                onOpenProfile(comment.author.username || comment.user_id);
                              }}
                              className="focus:outline-none"
                            >
                              <img
                                src={comment.author.avatar}
                                alt={comment.author.name}
                                className="w-8 h-8 rounded-full object-cover border border-slate-200"
                              />
                            </button>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-900">
                                  {comment.author.name}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  @{comment.author.username}
                                </span>
                                {comment.user_id === authorId && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 bg-blue-100 text-blue-800 text-[10px] font-semibold rounded">
                                    <ShieldCheck className="w-2.5 h-2.5" />
                                    <span>Author</span>
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400">
                                {new Date(comment.created_at).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                          </div>

                          {/* Comment Action Icons */}
                          <div className="flex items-center gap-1.5">
                            {isCommentOwner && (
                              <button
                                onClick={() => {
                                 setEditingCommentId(comment.id);
                                  setEditingText(comment.content);
                                }}
                                className="p-1 text-slate-400 hover:text-blue-600 rounded transition"
                                title="Edit comment"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => {
                                  if (window.confirm('Delete this comment?')) {
                                    onDeleteComment(article.id, comment.id);
                                    showToast('Comment deleted');
                                  }
                                }}
                                className="p-1 text-slate-400 hover:text-red-600 rounded transition"
                                title={
                                  isCommentOwner ? 'Delete comment' : 'Moderate/Delete comment'
                                }
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Comment Content / Edit Mode */}
                        {editingCommentId === comment.id ? (
                          <div className="space-y-2 pt-1">
                            <textarea
                              rows={2}
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingCommentId(null)}
                                className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200 rounded"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(comment.id)}
                                className="px-3 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            {comment.content}
                          </p>
                        )}

                        {/* Reply Button Trigger */}
                        <div className="flex items-center gap-3 pt-1">
                          <button
                            onClick={() => {
                              if (replyingToId === comment.id) {
                                setReplyingToId(null);
                              } else {
                                setReplyingToId(comment.id);
                                setReplyText(`@${comment.author.username} `);
                              }
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                          >
                            <CornerDownRight className="w-3 h-3" />
                            <span>Reply</span>
                          </button>
                        </div>

                        {/* Nested Reply Form */}
                        {replyingToId === comment.id && (
                          <div className="ml-6 pl-3 border-l-2 border-blue-500 pt-2 space-y-2">
                            <textarea
                              rows={2}
                              autoFocus
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={`Reply to @${comment.author.username}...`}
                              className="w-full p-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => setReplyingToId(null)}
                                className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-200 rounded"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => handlePostReply(comment.id)}
                                className="px-3 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded"
                              >
                                Send Reply
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Render Nested Replies (1 Level Deep) */}
                        {comment.replies && comment.replies.length > 0 && (
                          <div className="space-y-2.5 ml-5 sm:ml-8 pl-3 border-l-2 border-slate-200 pt-2">
                            {comment.replies.map((reply) => {
                              const isReplyOwner =
                                isAuthenticated &&
                                (reply.user_id === currentProfile.id ||
                                  reply.author.name.toLowerCase() ===
                                    currentProfile.full_name.toLowerCase());
                              const canDeleteReply = isReplyOwner || isOwnArticle;

                              return (
                                <div
                                  key={reply.id}
                                  className="p-3 bg-white border border-slate-200 rounded-lg space-y-1.5"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <button
                                        onClick={() => {
                                          onClose();
                                          onOpenProfile(reply.author.username || reply.user_id);
                                        }}
                                      >
                                        <img
                                          src={reply.author.avatar}
                                          alt={reply.author.name}
                                          className="w-6 h-6 rounded-full object-cover border border-slate-200"
                                        />
                                      </button>
                                      <span className="text-xs font-bold text-slate-900">
                                        {reply.author.name}
                                      </span>
                                      <span className="text-[10px] text-slate-500">
                                        @{reply.author.username}
                                      </span>
                                      {reply.user_id === authorId && (
                                        <span className="text-[9px] px-1 bg-blue-100 text-blue-800 font-semibold rounded">
                                          Author
                                        </span>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-1">
                                      {isReplyOwner && (
                                        <button
                                          onClick={() => {
                                            setEditingCommentId(reply.id);
                                            setEditingText(reply.content);
                                          }}
                                          className="p-1 text-slate-400 hover:text-blue-600 rounded"
                                        >
                                          <Edit2 className="w-3 h-3" />
                                        </button>
                                      )}
                                      {canDeleteReply && (
                                        <button
                                          onClick={() => {
                                            if (window.confirm('Delete this reply?')) {
                                              onDeleteComment(article.id, reply.id);
                                              showToast('Reply deleted');
                                            }
                                          }}
                                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {editingCommentId === reply.id ? (
                                    <div className="space-y-2 pt-1">
                                      <textarea
                                        rows={2}
                                        value={editingText}
                                        onChange={(e) => setEditingText(e.target.value)}
                                        className="w-full p-2 text-xs bg-slate-50 border border-slate-300 rounded focus:outline-none"
                                      />
                                      <div className="flex justify-end gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setEditingCommentId(null)}
                                          className="px-2 py-0.5 text-xs text-slate-600"
                                        >
                                          Cancel
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleSaveEdit(reply.id)}
                                          className="px-2.5 py-0.5 text-xs font-semibold text-white bg-blue-600 rounded"
                                        >
                                          Save
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="text-xs text-slate-700 leading-relaxed">
                                      {reply.content}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* --- Sticky Bottom Social Action Bar --- */}
          <div className="flex items-center justify-between px-6 py-3.5 bg-white border-t border-slate-200 shadow-lg sticky bottom-0 z-30 flex-shrink-0">
            <div className="flex items-center gap-3 sm:gap-6">
              {/* Like Action */}
              <button
                onClick={() => {
                  if (!isAuthenticated) {
                    onOpenAuth();
                    showToast('Please sign in to like articles');
                    return;
                  }
                  onToggleLike(article.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition ${
                  isLiked
                    ? 'bg-red-50 text-red-600 border border-red-200'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-red-600'
                }`}
              >
                <Heart
                  className={`w-4 h-4 transition-transform active:scale-125 ${
                    isLiked ? 'fill-red-600 text-red-600' : ''
                  }`}
                />
                <span>{article.likes_count || 0}</span>
              </button>

              {/* Comment Count / Scroll Button */}
              <button
                onClick={handleScrollToComments}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-blue-600 transition"
              >
                <MessageCircle className="w-4 h-4 text-slate-500" />
                <span>{totalCommentsCount}</span>
              </button>

              {/* Bookmark / Save Action */}
              <button
                onClick={async () => {
                  if (!isAuthenticated) {
                    onOpenAuth();
                    showToast('Please sign in to bookmark articles');
                    return;
                  }
                  onToggleBookmark(article.id);
                  showToast(isBookmarked ? 'Removed from saved articles' : 'Saved to your reading list!');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition ${
                  isBookmarked
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${isBookmarked ? 'fill-blue-600 text-blue-600' : ''}`}
                />
                <span className="hidden sm:inline">
                  {isBookmarked ? 'Saved' : 'Save'}
                </span>
              </button>
            </div>

            {/* Share Action */}
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-600" />
              <span>Share Article</span>
            </button>
          </div>
        </div>
      </div>

      {/* Lightbox Modal for Images */}
      {lightboxImage && (
        <ImageLightboxModal
          isOpen={Boolean(lightboxImage)}
          onClose={() => setLightboxImage(null)}
          imageUrl={lightboxImage.url}
          altText={lightboxImage.alt}
          title={lightboxImage.title}
        />
      )}
    </>
  );
};
