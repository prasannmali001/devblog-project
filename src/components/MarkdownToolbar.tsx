import React from 'react';
import {
  Image as ImageIcon,
  Bold,
  Italic,
  Code,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Minus,
  FileCode2,
} from 'lucide-react';

interface MarkdownToolbarProps {
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  content: string;
  setContent: (value: string) => void;
  onOpenInsertImage: () => void;
  disabled?: boolean;
}

export const MarkdownToolbar: React.FC<MarkdownToolbarProps> = ({
  textareaRef,
  content,
  setContent,
  onOpenInsertImage,
  disabled = false,
}) => {
  const insertFormatting = (prefix: string, suffix = '', defaultText = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end) || defaultText;

    const replacement = `${prefix}${selectedText}${suffix}`;
    const newContent = content.substring(0, start) + replacement + content.substring(end);

    setContent(newContent);

    // Set cursor position after edit
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selectedText.length
      );
    }, 0);
  };

  const insertLinePrefix = (linePrefix: string, defaultText = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end) || defaultText;

    // Ensure leading newline if not start of text
    const needsLeadingNewline = start > 0 && content[start - 1] !== '\n';
    const leading = needsLeadingNewline ? '\n' : '';

    const replacement = `${leading}${linePrefix} ${selectedText}\n`;
    const newContent = content.substring(0, start) + replacement + content.substring(end);

    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      const newCursor = start + leading.length + linePrefix.length + 1;
      textarea.setSelectionRange(newCursor, newCursor + selectedText.length);
    }, 0);
  };

  const insertCodeBlock = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end) || '// write code here\nconsole.log("Hello, DevBlog!");';

    const needsLeadingNewline = start > 0 && content[start - 1] !== '\n';
    const leading = needsLeadingNewline ? '\n' : '';

    const replacement = `${leading}\`\`\`tsx\n${selectedText}\n\`\`\`\n`;
    const newContent = content.substring(0, start) + replacement + content.substring(end);

    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      const newCursor = start + leading.length + 7;
      textarea.setSelectionRange(newCursor, newCursor + selectedText.length);
    }, 0);
  };

  const insertLink = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end) || 'link text';

    const replacement = `[${selectedText}](https://example.com)`;
    const newContent = content.substring(0, start) + replacement + content.substring(end);

    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      const urlStart = start + selectedText.length + 3;
      textarea.setSelectionRange(urlStart, urlStart + 'https://example.com'.length);
    }, 0);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-1 p-1.5 bg-slate-100 border border-slate-200 rounded-t-lg text-slate-700">
      {/* Left Formatting Group */}
      <div className="flex flex-wrap items-center gap-0.5 sm:gap-1">
        {/* Insert Image Button - Prominent */}
        <button
          type="button"
          disabled={disabled}
          onClick={onOpenInsertImage}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition shadow-xs"
          title="Insert inline image into markdown"
        >
          <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
          <span>Insert Image</span>
        </button>

        <div className="h-4 w-px bg-slate-300 mx-1 hidden sm:block" />

        {/* Headings */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => insertLinePrefix('##', 'Section Heading')}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Heading 2 (## Title)"
        >
          <Heading2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => insertLinePrefix('###', 'Subheading')}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Heading 3 (### Subtitle)"
        >
          <Heading3 className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-300 mx-0.5" />

        {/* Bold & Italic */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => insertFormatting('**', '**', 'bold text')}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Bold (**text**)"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => insertFormatting('*', '*', 'italic text')}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Italic (*text*)"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-300 mx-0.5" />

        {/* Code & Code Block */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => insertFormatting('`', '`', 'code')}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Inline Code (`code`)"
        >
          <Code className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={insertCodeBlock}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Code Block (```...```)"
        >
          <FileCode2 className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-300 mx-0.5" />

        {/* Lists & Quotes */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => insertLinePrefix('-', 'List item')}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Bullet List (- item)"
        >
          <List className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => insertLinePrefix('1.', 'Numbered item')}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Numbered List (1. item)"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => insertLinePrefix('>', 'Quoted note or tip')}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Blockquote (> quote)"
        >
          <Quote className="w-3.5 h-3.5" />
        </button>

        {/* Link & Divider */}
        <button
          type="button"
          disabled={disabled}
          onClick={insertLink}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Hyperlink ([text](url))"
        >
          <LinkIcon className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => insertLinePrefix('---')}
          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition"
          title="Horizontal divider (---)"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
      </div>

      <span className="text-[10px] text-slate-400 font-mono hidden sm:inline px-1">
        Markdown Supported
      </span>
    </div>
  );
};
