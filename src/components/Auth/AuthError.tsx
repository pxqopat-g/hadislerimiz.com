import React from 'react';

interface AuthErrorProps {
  message: string | null;
}

export function AuthError({ message }: AuthErrorProps) {
  if (!message) return null;

  return (
    <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
      {message}
      {!import.meta.env.VITE_API_URL && (
        <div className="mt-2 text-xs">
          VITE_API_URL ortam değişkeni tanımlı değil.
        </div>
      )}
    </div>
  );
}
