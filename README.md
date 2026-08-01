# Khan AI – Full-Stack AI Chatbot

Khan AI is a premium, full-stack AI chatbot built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, SQLite (via built-in Node 22+ `node:sqlite`), and the OpenRouter API.

## Features

- **High-End UI/UX**: OLED dark design with ethereal glass panels, smooth cubic-bezier transitions, and beautiful typography presets.
- **Splash Screen**: Interactive entrance wordmark and radial grid backgrounds.
- **SSE Streaming**: Real-time response streaming using SSE (Server-Sent Events) from OpenRouter.
- **SQLite Persistence**: Chat memory stored locally inside SQLite, using native Node.js capabilities (zero compilation dependencies).
- **Responsive Design**: Clean sidebar for conversation history, collapsing to a hamburger drawer on mobile.
- **Interactive Prompts**: One-click quick suggestion cards for instant exploration.

## Tech Stack

- **Frontend**: Next.js 16 (App Router) + TypeScript + Tailwind CSS (v4) + shadcn/ui
- **Backend API**: Next.js route handlers
- **AI Model**: `google/gemma-4-31b-it:free` via OpenRouter API
- **Local DB**: SQLite via Node.js built-in `node:sqlite` (requires Node.js v22.5.0 or later)

## Getting Started

### 1. Setup Environment Variables

Duplicate the example environment file:

```bash
cp .env.local.example .env.local
```

Open `.env.local` and paste your OpenRouter API key:

```env
OPENROUTER_API_KEY=sk-or-v1-your-key-here
```

### 2. Install Dependencies

Install the packages:

```bash
npm install
```

### 3. Run Development Server

Launch the local server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## Troubleshooting

- **Database Errors**: Ensure you're running Node.js version 22.5.0 or higher. Since Node 22.5.0, `node:sqlite` is built into the runtime, making native module compilation unnecessary.
- **Model Rate Limits**: `google/gemma-4-31b-it:free` is a free model provided by OpenRouter, and can occasionally be rate-limited during high traffic.
