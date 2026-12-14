import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { uploadArticleMedia } from '../lib/storage';

interface InsertImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertImage: (markdownString: string) => void;
  showToast?: (msg: string) => void;
}

export const InsertImageModal: React.FC<InsertImageModalProps> = ({
  isOpen,
  onClose,
  onInsertImage,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'url'>('upload');
  const [urlInput, setUrlInput] = useState('');
  const [caption, setCaption] = useState('');
  const [uploadedUrl, setUploadedUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset states on open
  useEffect(() => {
    if (isOpen) {
      setUrlInput('');
      setCaption('');
      setUploadedUrl('');
      setUploadError(null);
      setIsUploading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const result = await uploadArticleMedia(file, 'inline');
      if (result.error && !result.url) {
        setUploadError(result.error);
        if (showToast) showToast(result.error);
      } else {
        setUploadedUrl(result.url);
        // Default caption from file name if empty
        if (!caption) {
          const defaultCap = file.name
            .replace(/\.[^/.]+$/, '')
            .replace(/[-_]/g, ' ')
            .trim();
          setCaption(defaultCap);
        }
        if (result.isFallback && result.error && showToast) {
          showToast(result.error);
        } else if (showToast) {
          showToast('Image uploaded successfully!');
        }
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload inline image.';
      setUploadError(msg);
      if (showToast) showToast(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isUploading) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (isUploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const targetImageUrl = activeTab === 'upload' ? uploadedUrl : urlInput.trim();

  const handleConfirmInsert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetImageUrl) {
      setUploadError('Please select or upload an image first.');
      return;
    }

    const cleanCaption = caption.trim() || 'Article illustration';
    // Standard markdown image injection syntax
    const markdown = `\n\n![${cleanCaption}](${targetImageUrl})\n\n`;

    onInsertImage(markdown);
    if (showToast) showToast('Image inserted into content');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col relative animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Insert Image into Article
              </h3>
              <p className="text-xs text-slate-500">
                Embed diagrams, screenshots, or code visuals into Markdown.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleConfirmInsert} className="p-5 space-y-4 overflow-y-auto max-h-[80vh]">
          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-slate-200 pb-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('upload');
                setUploadError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                activeTab === 'upload'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Image</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('url');
                setUploadError(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                activeTab === 'url'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LinkIcon className="w-3.5 h-3.5" />
              <span>Image URL</span>
            </button>
          </div>

          {/* Error notice */}
          {uploadError && (
            <div className="flex items-center gap-2 p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* Upload Tab Panel */}
          {activeTab === 'upload' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                disabled={isUploading}
                onChange={handleFileChange}
                className="hidden"
              />

              {uploadedUrl ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-36 flex items-center justify-center group">
                  <img
                    src={uploadedUrl}
                    alt="Uploaded preview"
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                    >
                      Choose Different Image
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadedUrl('')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="absolute top-2 left-2 bg-emerald-600 text-white px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Uploaded</span>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 ${
                    isDragOver
                      ? 'border-blue-500 bg-blue-50/60'
                      : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
                  }`}
                >
                  {isUploading ? (
                    <div className="py-2 flex flex-col items-center gap-2">
                      <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                      <span className="text-xs font-semibold text-slate-700">
                        Uploading image to storage...
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Upload className="w-4 h-4" />
                      </div>
                      <div className="text-xs font-bold text-slate-800">
                        Click to select image <span className="font-normal text-slate-500">or drag & drop</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        PNG, JPG, WebP, GIF, SVG up to 10MB
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* URL Tab Panel */}
          {activeTab === 'url' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Image Web URL <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-... or CDN URL"
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                />
              </div>

              {urlInput.trim() && (
                <div className="mt-2 h-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center">
                  <img
                    src={urlInput.trim()}
                    alt="Preview"
                    className="h-full w-auto object-contain"
                    onError={() => setUploadError('Unable to load image from provided URL. Please check the link.')}
                  />
                </div>
              )}
            </div>
          )}

          {/* Caption / Alt Text Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Caption / Alt Description <span className="text-slate-400 font-normal">(Recommended)</span>
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="e.g. Distributed System Architecture Diagram with Redis Cluster"
              className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
            />
            <p className="text-[11px] text-slate-400">
              This caption will be displayed right below the rendered image in the article.
            </p>
          </div>

          {/* Markdown Injected Preview Snippet */}
          {targetImageUrl && (
            <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-700 truncate">
              <span className="text-blue-600 font-semibold">Markdown:</span>{' '}
              {`![${caption || 'caption'}](${targetImageUrl})`}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!targetImageUrl || isUploading}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Insert Image</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
