import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import {
  Bot,
  Sparkles,
  X,
  Send,
  Trash2,
  Copy,
  Check,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';

// Initialize GoogleGenAI SDK with Vite environment variable
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || '' });

const MODEL_NAME = 'gemini-2.5-flash';
const SYSTEM_INSTRUCTION =
  'You are DevBot, a helpful AI assistant for the DevBlog platform. You help developers brainstorm article ideas, summarize tech articles, explain code, and troubleshoot bugs. Keep answers concise, clear, and well-structured using Markdown.';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
}

const QUICK_PROMPTS = [
  { label: '💡 Suggest blog ideas', prompt: 'Suggest 3 unique, trending technical blog post ideas for modern web developers.' },
  { label: '📝 Outline an article', prompt: 'Create a comprehensive blog article outline on building production-ready Next.js applications.' },
  { label: '⚡ Explain RAG architecture', prompt: 'Explain Retrieval-Augmented Generation (RAG) architecture concisely with key components and a simple workflow.' },
];

// Helper to format time
const formatTime = () => {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// Component for rendering inline code, bold, italics, links
const InlineMarkdown: React.FC<{ text: string }> = ({ text }) => {
  // Regex pattern matching:
  // 1: Inline code `...`
  // 2: Bold **...**
  // 3: Italic *...*
  // 4: Links [label](url)
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  const parts = text.split(regex);

  return (
    <span>
      {parts.map((part, idx) => {
        if (!part) return null;

        // Inline code
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 mx-0.5 text-xs font-mono bg-slate-200/80 text-blue-700 rounded font-semibold border border-slate-300/50"
            >
              {part.slice(1, -1)}
            </code>
          );
        }

        // Bold
        if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
          return (
            <strong key={idx} className="font-semibold text-slate-900">
              {part.slice(2, -2)}
            </strong>
          );
        }

        // Italic
        if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
          return (
            <em key={idx} className="italic text-slate-800">
              {part.slice(1, -1)}
            </em>
          );
        }

        // Links
        const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
        if (linkMatch) {
          return (
            <a
              key={idx}
              href={linkMatch[2]}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:text-blue-800 underline font-medium"
            >
              {linkMatch[1]}
            </a>
          );
        }

        return <span key={idx}>{part}</span>;
      })}
    </span>
  );
};

// Markdown renderer for Bot responses
const BotMarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const lines = content.split('\n');
  const nodes: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let codeLanguage = '';
  let codeBlockCounter = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code blocks: ```ts ... ```
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        const fullCode = codeLines.join('\n');
        const currentIndex = codeBlockCounter++;
        const lang = codeLanguage || 'code';
        nodes.push(
          <div
            key={`code-${i}`}
            className="my-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 overflow-hidden shadow-sm"
          >
            <div className="flex items-center justify-between px-3.5 py-1.5 bg-slate-950/80 border-b border-slate-800 text-[11px] font-mono text-slate-400">
              <span>{lang}</span>
              <button
                type="button"
                onClick={() => handleCopy(fullCode, currentIndex)}
                className="flex items-center gap-1 px-2 py-0.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition"
              >
                {copiedIndex === currentIndex ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-sans">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span className="font-sans">Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3 text-xs font-mono overflow-x-auto text-emerald-300 leading-relaxed">
              <code>{fullCode}</code>
            </pre>
          </div>
        );
        inCodeBlock = false;
        codeLines = [];
        codeLanguage = '';
      } else {
        inCodeBlock = true;
        codeLanguage = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      nodes.push(
        <h4 key={`h3-${i}`} className="text-sm font-bold text-slate-900 mt-3 mb-1 tracking-tight">
          <InlineMarkdown text={line.slice(4)} />
        </h4>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      nodes.push(
        <h3 key={`h2-${i}`} className="text-base font-bold text-slate-900 mt-3.5 mb-1.5 tracking-tight">
          <InlineMarkdown text={line.slice(3)} />
        </h3>
      );
      continue;
    }
    if (line.startsWith('# ')) {
      nodes.push(
        <h2 key={`h1-${i}`} className="text-lg font-bold text-slate-900 mt-4 mb-2 tracking-tight">
          <InlineMarkdown text={line.slice(2)} />
        </h2>
      );
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      nodes.push(
        <blockquote
          key={`quote-${i}`}
          className="border-l-2 border-blue-500 pl-3 my-2 text-xs italic text-slate-600 bg-blue-50/40 py-1 rounded-r"
        >
          <InlineMarkdown text={line.slice(2)} />
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (line.match(/^(\*|-)\s+/)) {
      nodes.push(
        <div key={`li-${i}`} className="flex items-start gap-2 my-1 text-xs text-slate-700 leading-relaxed">
          <span className="text-blue-500 mt-0.5 font-bold leading-none">•</span>
          <div className="flex-1">
            <InlineMarkdown text={line.replace(/^(\*|-)\s+/, '')} />
          </div>
        </div>
      );
      continue;
    }

    // Ordered list
    const numMatch = line.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      nodes.push(
        <div key={`oli-${i}`} className="flex items-start gap-2 my-1 text-xs text-slate-700 leading-relaxed">
          <span className="text-blue-600 font-semibold text-[11px] mt-0.5">{numMatch[1]}.</span>
          <div className="flex-1">
            <InlineMarkdown text={numMatch[2]} />
          </div>
        </div>
      );
      continue;
    }

    // Empty lines
    if (!line.trim()) {
      nodes.push(<div key={`sp-${i}`} className="h-1.5" />);
      continue;
    }

    // Standard paragraph
    nodes.push(
      <p key={`p-${i}`} className="my-1 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
        <InlineMarkdown text={line} />
      </p>
    );
  }

  return <div className="space-y-0.5">{nodes}</div>;
};

export const DevBotChat: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'bot',
      text: "👋 Hi! I'm **DevBot**, your AI assistant for **DevBlog**.\n\nAsk me anything: brainstorm article ideas, explain code snippets, outline drafts, or debug issues! What are you working on today?",
      timestamp: formatTime(),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll when messages update or typing state changes
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    if (!apiKey) {
      setErrorMessage('VITE_GEMINI_API_KEY is not defined in your .env file.');
      return;
    }

    setErrorMessage(null);
    setInputText('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: formatTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    try {
      // Build conversation history for the model
      const contents = [
        ...messages
          .filter((m) => m.id !== 'welcome-1')
          .map((m) => ({
            role: m.sender === 'user' ? 'user' : 'model',
            parts: [{ text: m.text }],
          })),
        { role: 'user', parts: [{ text }] },
      ];

      let botText = '';

      try {
        // Primary call: gemini-2.5-flash as configured
        const response = await ai.models.generateContent({
          model: MODEL_NAME,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        });
        botText = response.text || "I'm sorry, I couldn't generate a response. Please try again.";
      } catch (genError: any) {
        // Automatic fallback if gemini-2.5-flash returns 404 / unavailable for this key
        const errMsg = genError?.message || '';
        if (
          errMsg.includes('404') ||
          errMsg.includes('not found') ||
          errMsg.includes('no longer available') ||
          genError?.status === 404
        ) {
          const fallbackResponse = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
            },
          });
          botText = fallbackResponse.text || "I'm sorry, I couldn't generate a response. Please try again.";
        } else {
          throw genError;
        }
      }

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: botText,
        timestamp: formatTime(),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.error('DevBot Error:', err);
      const friendlyError =
        err?.message?.includes('API_KEY_INVALID') || err?.message?.includes('API key')
          ? 'Invalid Gemini API key. Please check your VITE_GEMINI_API_KEY in .env.'
          : 'Unable to reach DevBot right now. Please check your connection or API key and try again.';

      setErrorMessage(friendlyError);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-err-${Date.now()}`,
          sender: 'bot',
          text: `⚠️ **Error:** ${friendlyError}`,
          timestamp: formatTime(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'bot',
        text: "👋 Chat reset! I'm ready for new questions. What would you like help with?",
        timestamp: formatTime(),
      },
    ]);
    setErrorMessage(null);
  };

  return (
    <>
      {/* 1. Floating Circular Trigger Button */}
      <button
        type="button"
        id="devbot-trigger-button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-600/30 flex items-center justify-center transition-all duration-300 hover:scale-105 active:scale-95 group focus:outline-none focus:ring-4 focus:ring-blue-300"
        title={isOpen ? 'Close DevBot AI' : 'Chat with DevBot AI'}
        aria-label="Toggle DevBot AI Chat"
      >
        {isOpen ? (
          <X className="w-6 h-6 transition-transform duration-200 group-hover:rotate-90" />
        ) : (
          <div className="relative flex items-center justify-center">
            <Bot className="w-6 h-6 transition-transform duration-200 group-hover:scale-110" />
            <Sparkles className="w-3.5 h-3.5 text-amber-300 absolute -top-1 -right-1 animate-pulse" />
          </div>
        )}
      </button>

      {/* 2. Collapsible Chat Window Modal */}
      {isOpen && (
        <div
          id="devbot-chat-window"
          className="fixed bottom-24 right-6 z-40 w-[92vw] sm:w-[420px] md:w-[450px] h-[580px] max-h-[80vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white px-4 py-3.5 flex items-center justify-between shadow-sm flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm tracking-tight text-white leading-tight">DevBot AI</h3>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[10px] font-medium bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Online
                  </span>
                </div>
                <p className="text-[11px] text-blue-150 text-blue-100/90 font-normal">
                  Powered by Gemini 2.5 Flash
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                className="p-1.5 hover:bg-white/15 rounded-lg text-white/80 hover:text-white transition"
                title="Clear chat history"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/15 rounded-lg text-white/80 hover:text-white transition"
                title="Minimize DevBot"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Missing API Key Error Banner */}
          {!apiKey && (
            <div className="bg-amber-50 border-b border-amber-200 px-3.5 py-2 text-amber-800 text-xs flex items-center gap-2 font-medium flex-shrink-0">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <div className="flex-1">
                <span>Missing </span>
                <code className="font-mono bg-amber-100 text-amber-900 px-1 py-0.5 rounded text-[11px]">
                  VITE_GEMINI_API_KEY
                </code>
                <span> in .env</span>
              </div>
            </div>
          )}

          {/* Active Error Banner */}
          {errorMessage && apiKey && (
            <div className="bg-rose-50 border-b border-rose-200 px-3.5 py-2 text-rose-800 text-xs flex items-center justify-between gap-2 font-medium flex-shrink-0">
              <div className="flex items-center gap-2 overflow-hidden">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span className="truncate">{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-rose-500 hover:text-rose-700 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Chat Messages Scrollable Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
            {messages.map((message) => {
              const isUser = message.sender === 'user';
              return (
                <div
                  key={message.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className={`flex items-start gap-2 max-w-[88%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                    {!isUser && (
                      <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}

                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm shadow-sm ${
                        isUser
                          ? 'bg-blue-600 text-white rounded-tr-xs'
                          : 'bg-white text-slate-800 border border-slate-200/90 rounded-tl-xs'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap leading-relaxed">{message.text}</p>
                      ) : (
                        <BotMarkdownRenderer content={message.text} />
                      )}
                    </div>
                  </div>

                  <span
                    className={`text-[10px] text-slate-400 mt-1 px-1 ${
                      isUser ? 'text-right' : 'text-left ml-9'
                    }`}
                  >
                    {message.timestamp}
                  </span>
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-start gap-2 max-w-[85%] animate-in fade-in duration-150">
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-xs px-4 py-3 shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" />
                  <span className="text-[11px] text-slate-400 font-medium ml-1">DevBot is thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 pt-2 pb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-100 bg-white flex-shrink-0">
            {QUICK_PROMPTS.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(chip.prompt)}
                disabled={isTyping}
                className="px-2.5 py-1 text-[11px] bg-slate-100 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 text-slate-600 rounded-full border border-slate-200/80 whitespace-nowrap transition cursor-pointer flex-shrink-0 font-medium active:scale-95 disabled:opacity-50"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Input Box Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2 flex-shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              id="devbot-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={apiKey ? 'Ask DevBot anything...' : 'Configure API key to chat...'}
              disabled={isTyping || !apiKey}
              className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 transition"
            />
            <button
              type="submit"
              id="devbot-send-button"
              disabled={!inputText.trim() || isTyping || !apiKey}
              className="p-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:hover:bg-blue-600 text-white rounded-xl transition shadow-sm active:scale-95 flex items-center justify-center"
              title="Send message"
              aria-label="Send message to DevBot"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default DevBotChat;
