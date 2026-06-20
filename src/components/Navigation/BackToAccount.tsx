import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function BackToAccount() {
  return (
    <Link
      to="/giris"
      className="inline-flex items-center gap-2 text-sm text-amber-600 hover:text-amber-700 mb-4"
    >
      <ArrowLeft className="w-4 h-4" />
      Hesabıma Dön
    </Link>
  );
}
