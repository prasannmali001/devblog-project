# 🚀 DevBlog — Full-Stack Developer Blogging & AI Platform

**DevBlog** is a modern, serverless developer blogging platform where engineers and students can write technical articles in Markdown, upload cover and inline media, interact socially (likes, comments, bookmarks, follows), and brainstorm or debug code using **DevBot**, an integrated Google Gemini AI assistant.

---

## 💡 Project Idea (In Simple Words)

Most blogging sites either feel bloated or lack developer-friendly tools. **DevBlog** solves this by combining:
1. **Clean Technical Publishing:** Write articles in Markdown with instant cover image uploads and inline diagrams.
2. **Real-Time Developer Community:** Like, comment, bookmark, follow authors, and track article views & analytics.
3. **Built-in AI Co-Pilot (`DevBot`):** A floating AI assistant powered by Google Gemini 2.5 Flash that helps readers summarize complex posts and helps writers brainstorm titles, outlines, and code examples.
4. **Zero Custom Backend Server:** Powered entirely by **Supabase (PostgreSQL + Auth + Storage)** with Row Level Security (RLS), deployed globally on **Vercel**.

---

## 🏗️ System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client ["💻 Frontend — React 18 + Vite + TypeScript"]
        UI["UI Modals & Feeds<br/>(ArticleGrid, ArticleModal, WriteModal)"]
        MediaUI["Media Pickers<br/>(CoverImagePicker, InsertImageModal)"]
        BotUI["DevBot AI Chat<br/>(DevBotChat.tsx)"]
        Bridge["Data & Storage Layer<br/>(src/lib/supabase.ts, socialStore.ts, storage.ts)"]
    end

    subgraph Supabase ["☁️ Supabase Serverless Backend"]
        Auth["🔐 Supabase Auth<br/>(Email/Password & JWT Sessions)"]
        DB[("🗄️ PostgreSQL Database<br/>profiles, articles, comments,<br/>likes, bookmarks, follows")]
        RLS["🛡️ Row Level Security (RLS)<br/>(Public Read / Author-Only Edit & Delete)"]
        Bucket["🖼️ Supabase Storage<br/>(Public Bucket: 'article-media')"]
    end

    subgraph AI ["✨ External AI Service"]
        Gemini["🤖 Google AI Studio<br/>(Gemini 2.5 Flash via @google/genai)"]
    end

    UI <--> Bridge
    MediaUI <--> Bridge
    Bridge <-->|HTTPS / REST| Auth
    Bridge <-->|Protected by RLS| RLS
    RLS <--> DB
    Bridge <-->|Upload & Public URLs| Bucket
    BotUI <-->|Direct SDK Prompting| Gemini