import React from 'react';

export default function LoadingSpinner({ fullScreen = false, size = 'md', message = '' }) {
  const sizes = { sm: 'w-6 h-6', md: 'w-10 h-10', lg: 'w-16 h-16' };

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`${sizes[size]} border-4 border-blue-500/30 border-t-blue-400 rounded-full animate-spin`} />
      {message && <p className="text-white/60 text-sm">{message}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-sky-950/80">
        {spinner}
      </div>
    );
  }

  return spinner;
}
