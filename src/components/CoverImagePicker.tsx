import React, { useState, useRef } from 'react';
import {
  Upload,
  Link as LinkIcon,
  Sparkles,
  Image as ImageIcon,
  Trash2,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Maximize2,
  Layers,
} from 'lucide-react';
import { Article } from '../data/articles';
import { CURATED_PRESET_COVERS, fileToDataUrl } from '../lib/storage';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface CoverImagePickerProps {
  coverImage: string;
  onChange: (url: string) => void;
  category: Article['category'];
  disabled?: boolean;
  onShowNotification?: (message: string) => void;
  onOpenLightbox?: (url: string, title?: string) => void;
}

export const CoverImagePicker: React.FC<CoverImagePickerProps> = ({
  coverImage,
  onChange,
  category,
  disabled = false,
  onShowNotification,
  onOpenLightbox,
}) => {
  const [isSelecting, setIsSelecting] = useState(!coverImage);
  const [activeTab, setActiveTab] = useState<'presets' | 'upload' | 'url'>('presets');
  const [urlInput, setUrlInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      const msg = 'Unsupported image format. Please upload PNG, JPG, WebP, GIF, or SVG.';
      setUploadError(msg);
      if (onShowNotification) onShowNotification(msg);
      return;
    }

    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      const msg = 'File is too large. Maximum image upload size is 10MB.';
      setUploadError(msg);
      if (onShowNotification) onShowNotification(msg);
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      if (isSupabaseConfigured) {
        const safeName = file.name.replace(/\s+/g, '-');
        const filePath = `covers/${Date.now()}-${safeName}`;

        const { error: storageError } = await supabase.storage
          .from('article-media')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
          });

        if (storageError) {
          throw new Error(storageError.message || 'Failed to upload cover image to storage.');
        }

        const { data: publicUrlData } = supabase.storage
          .from('article-media')
          .getPublicUrl(filePath);

        const publicUrl = publicUrlData?.publicUrl;
        if (!publicUrl || publicUrl.startsWith('blob:')) {
          throw new Error('Failed to generate a valid public URL for the uploaded image.');
        }

        setPreviewError(false);
        onChange(publicUrl);
        setIsSelecting(false);
        if (onShowNotification) {
          onShowNotification('Cover image uploaded successfully!');
        }
      } else {
        const localDataUrl = await fileToDataUrl(file);
        if (!localDataUrl || localDataUrl.startsWith('blob:')) {
          throw new Error('Failed to read image file.');
        }
        setPreviewError(false);
        onChange(localDataUrl);
        setIsSelecting(false);
        if (onShowNotification) {
          onShowNotification('Cover image ready (local mode)');
        }
      }
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload image.';
      setUploadError(msg);
      if (onShowNotification) onShowNotification(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
    // reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !isUploading) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || isUploading) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = urlInput.trim();
    if (!cleanUrl) return;

    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://') && !cleanUrl.startsWith('data:image/')) {
      setUploadError('Please provide a valid URL starting with https:// or http://');
      return;
    }

    setPreviewError(false);
    onChange(cleanUrl);
    setUrlInput('');
    setIsSelecting(false);
    setUploadError(null);
    if (onShowNotification) onShowNotification('Cover image updated via URL');
  };

  const handleSelectPreset = (url: string) => {
    setPreviewError(false);
    onChange(url);
    setIsSelecting(false);
    setUploadError(null);
    if (onShowNotification) onShowNotification('Preset cover image applied');
  };

  const handleRemoveCover = () => {
    setPreviewError(false);
    onChange('');
    setIsSelecting(true);
    if (onShowNotification) onShowNotification('Cover image removed');
  };

  const currentCategoryPresets = CURATED_PRESET_COVERS[category] || CURATED_PRESET_COVERS.Web;
  const extraPresets = [
    ...(CURATED_PRESET_COVERS.DevOps || []),
    ...(CURATED_PRESET_COVERS.Cybersecurity || []),
    ...(CURATED_PRESET_COVERS.General || []),
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-700">
          Cover Image <span className="text-slate-400 font-normal">(Optional banner)</span>
        </label>
        {coverImage && !isSelecting && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => setIsSelecting(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Change Cover</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={handleRemoveCover}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove</span>
            </button>
          </div>
        )}
      </div>

      {/* 1. Live Banner Preview (When an image is active and not currently changing) */}
      {coverImage && !isSelecting ? (
        <div className="relative group w-full h-44 sm:h-52 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-inner">
          {!coverImage.startsWith('blob:') && !previewError ? (
            <img
              src={coverImage}
              alt="Cover preview"
              onError={() => setPreviewError(true)}
              className="w-full h-full object-cover transition duration-300 group-hover:scale-102"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 flex items-center justify-center text-white text-xs font-semibold">
              Cover preview unavailable — click Change Image to pick another
            </div>
          )}

          {/* Gradient Overlay & Actions on Hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-black/20 to-transparent opacity-90 group-hover:opacity-100 transition flex flex-col justify-between p-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-white bg-slate-900/70 backdrop-blur-md rounded-md border border-white/20 shadow-sm">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Cover Image Selected</span>
              </span>

              {onOpenLightbox && (
                <button
                  type="button"
                  onClick={() => onOpenLightbox(coverImage, 'Cover Image Preview')}
                  className="p-1.5 text-white/80 hover:text-white bg-slate-900/60 hover:bg-slate-900/80 rounded-lg backdrop-blur-sm transition"
                  title="Expand full screen"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={disabled}
                onClick={() => setIsSelecting(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900/80 hover:bg-blue-600 rounded-lg backdrop-blur-md shadow-sm transition"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Change Image</span>
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={handleRemoveCover}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900/80 hover:bg-red-600 rounded-lg backdrop-blur-md shadow-sm transition"
              >
                <Trash2 className="w-3 h-3" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* 2. Cover Picker Multi-Tab Selector */
        <div className="border border-slate-200 rounded-xl bg-slate-50/70 overflow-hidden shadow-sm">
          {/* Tab Navigation */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100/70 px-3 pt-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('presets')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg transition border-b-2 ${
                  activeTab === 'presets'
                    ? 'border-blue-600 text-blue-600 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Preset Wallpapers</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg transition border-b-2 ${
                  activeTab === 'upload'
                    ? 'border-blue-600 text-blue-600 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('url')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg transition border-b-2 ${
                  activeTab === 'url'
                    ? 'border-blue-600 text-blue-600 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" />
                <span>Image URL</span>
              </button>
            </div>

            {coverImage && (
              <button
                type="button"
                onClick={() => setIsSelecting(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-700 px-2 py-1"
              >
                Cancel
              </button>
            )}
          </div>

          {/* Tab Content Panels */}
          <div className="p-3.5 bg-white">
            {/* Error Notification */}
            {uploadError && (
              <div className="mb-3 flex items-center gap-2 p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* TAB 1: Presets & Quick Picks */}
            {activeTab === 'presets' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-medium">
                    Curated for <strong>{category}</strong>:
                  </span>
                  <span>Click any image to select</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {currentCategoryPresets.map((preset, idx) => {
                    const isSelected = coverImage === preset.url;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectPreset(preset.url)}
                        className={`group relative h-20 sm:h-22 rounded-lg overflow-hidden border transition text-left ${
                          isSelected
                            ? 'ring-2 ring-blue-600 border-blue-600'
                            : 'border-slate-200 hover:border-blue-400 hover:shadow-sm'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-1.5">
                          <span className="text-[10px] font-semibold text-white truncate drop-shadow">
                            {preset.tag}
                          </span>
                        </div>
                        {isSelected && (
                          <div className="absolute top-1 right-1 bg-blue-600 text-white rounded-full p-0.5 shadow-sm">
                            <CheckCircle2 className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Additional Tech Presets Dropdown/Toggle */}
                <div className="pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                    <span className="flex items-center gap-1 font-medium">
                      <Layers className="w-3 h-3 text-slate-400" />
                      <span>More Tech & DevOps Themes:</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {extraPresets.map((preset, idx) => {
                      const isSelected = coverImage === preset.url;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectPreset(preset.url)}
                          className={`group relative h-16 rounded-lg overflow-hidden border transition text-left ${
                            isSelected
                              ? 'ring-2 ring-blue-600 border-blue-600'
                              : 'border-slate-200 hover:border-blue-400'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-full object-cover group-hover:scale-105 transition"
                          />
                          <div className="absolute inset-0 bg-slate-950/40 hover:bg-slate-950/20 transition flex items-end p-1.5">
                            <span className="text-[10px] font-semibold text-white truncate">
                              {preset.label}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Upload File */}
            {activeTab === 'upload' && (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  disabled={disabled || isUploading}
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
                    isDragOver
                      ? 'border-blue-500 bg-blue-50/50'
                      : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
                  } ${isUploading ? 'pointer-events-none opacity-80' : ''}`}
                >
                  {isUploading ? (
                    <div className="py-2 flex flex-col items-center gap-2">
                      <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
                      <span className="text-xs font-semibold text-slate-700">
                        Uploading cover to storage...
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Optimizing & preparing public media URL
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Upload className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-800">
                          Click to browse
                        </span>{' '}
                        <span className="text-xs text-slate-500">or drag and drop your image here</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Supports PNG, JPG, WebP, GIF, or SVG (Up to 10MB)
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: Image URL */}
            {activeTab === 'url' && (
              <form onSubmit={handleApplyUrl} className="space-y-3">
                <div className="relative">
                  <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    disabled={disabled}
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-... or external CDN link"
                    className="w-full pl-9 pr-24 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
                  />
                  <button
                    type="submit"
                    disabled={disabled || !urlInput.trim()}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md transition shadow-sm"
                  >
                    Set Cover
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Tip: You can use any high-resolution image URL from Unsplash, Imgur, or cloud storage.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
