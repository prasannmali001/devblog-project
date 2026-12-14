import React, { useEffect } from 'react';
import { X, ExternalLink, Copy, Check, ZoomIn } from 'lucide-react';

interface ImageLightboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  altText?: string;
  title?: string;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  altText,
  title,
}) => {
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !imageUrl) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(imageUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full max-h-[92vh] flex flex-col items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="w-full flex items-center justify-between pb-3 text-white/90">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium truncate max-w-[70%]">
            <ZoomIn className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="truncate">{title || altText || 'Image Preview'}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/20 hover:text-white rounded-lg backdrop-blur-sm transition"
              title="Copy Image URL"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copy Link</span>
                </>
              )}
            </button>

            <a
              href={imageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/20 hover:text-white rounded-lg backdrop-blur-sm transition"
              title="Open full resolution in new tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Open Original</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-300 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg backdrop-blur-sm transition"
              aria-label="Close full view"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Image Display Frame */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/80 shadow-2xl max-h-[75vh] flex items-center justify-center">
          <img
            src={imageUrl}
            alt={altText || 'Media item'}
            className="max-h-[75vh] max-w-full w-auto object-contain rounded-xl select-none"
          />
        </div>

        {/* Caption */}
        {altText && (
          <div className="mt-3 px-4 py-1.5 bg-slate-900/80 border border-white/10 rounded-full text-xs text-slate-300 text-center max-w-xl truncate">
            {altText}
          </div>
        )}
      </div>
    </div>
  );
};
