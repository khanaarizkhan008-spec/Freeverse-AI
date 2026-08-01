'use client';

import { useEffect, useState } from 'react';
import { AnimatedGradient } from '@/components/ui/animated-gradient';

interface SplashScreenProps {
  onComplete: () => void;
  username?: string;
}

export default function SplashScreen({ onComplete, username }: SplashScreenProps) {
  const [phase, setPhase] = useState<'entering' | 'welcome' | 'about' | 'exiting'>('entering');

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('welcome'), 100);
    const t2 = setTimeout(() => setPhase('about'), 1800);
    const t3 = setTimeout(() => setPhase('exiting'), 3200);
    const t4 = setTimeout(() => onComplete(), 3800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <div
      className="splash-screen"
      style={{
        opacity: phase === 'exiting' ? 0 : phase === 'welcome' || phase === 'about' ? 1 : 0,
        transform: phase === 'exiting' ? 'translateY(-20px) scale(0.98)' : phase === 'entering' ? 'translateY(12px) scale(0.96)' : 'translateY(0) scale(1)',
        transition: phase === 'exiting'
          ? 'opacity 0.6s cubic-bezier(0.32,0.72,0,1), transform 0.6s cubic-bezier(0.32,0.72,0,1)'
          : phase === 'entering'
            ? 'opacity 0.8s cubic-bezier(0.32,0.72,0,1), transform 0.8s cubic-bezier(0.32,0.72,0,1)'
            : 'opacity 0.5s ease, transform 0.5s ease',
      }}
    >
      <AnimatedGradient
        config={{ preset: 'Aurora', speed: 20 }}
        noise={{ opacity: 0.03 }}
        className="!fixed !inset-0"
      />
      <div className="splash-content relative z-10">
        <div className="splash-orb" />
        {phase === 'welcome' && (
          <div className="splash-wordmark">
            <h1 className="splash-title">Welcome  {username}</h1>
            {username && (
              <span className="splash-sub"></span>
            )}
          </div>
        )}
        {phase === 'about' && (
          <div className="splash-wordmark">
            <h1 className="splash-title">Freeverse</h1>
            <span className="splash-sub"> AI</span>
          </div>
        )}
      </div>
    </div>
  );
}