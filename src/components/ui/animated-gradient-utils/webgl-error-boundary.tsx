'use client';

import React, { Component, ReactNode } from 'react';

interface WebGLErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

export class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.warn('WebGL component error, falling back:', error.message);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface WebGLFallbackProps {
  className?: string;
  style?: React.CSSProperties;
}

export function WebGLFallback({ className, style }: WebGLFallbackProps) {
  return (
    <div
      className={className}
      style={{
        background:
          'linear-gradient(135deg, #0a001a 0%, #1a0b2e 40%, #2d1b4e 70%, #1a0b2e 100%)',
        ...style,
      }}
    />
  );
}
