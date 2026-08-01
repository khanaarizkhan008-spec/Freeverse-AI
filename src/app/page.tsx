'use client';

import { useState, useEffect } from 'react';
import SplashScreen from '@/components/chat/SplashScreen';
import ChatInterface from '@/components/chat/ChatInterface';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [username, setUsername] = useState('');

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/session');
        if (res.ok) {
          const data = await res.json();
          setIsAuthenticated(true);
          setUsername(data.user?.username || '');
        } else {
          window.location.href = '/login';
        }
      } catch {
        window.location.href = '/login';
      }
    };
    checkAuth();
  }, []);

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#050505]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
          <p className="text-white/50 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} username={username} />;
  }

  return <ChatInterface />;
}
