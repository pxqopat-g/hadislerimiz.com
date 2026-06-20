import React from 'react';
import { useRouteError } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

interface ErrorResponse {
  status?: number;
  statusText?: string;
  message?: string;
}

export function ErrorPage() {
  const error = useRouteError() as ErrorResponse;
  
  const getErrorMessage = () => {
    switch (error.status) {
      case 404:
        return 'Aradığınız sayfa bulunamadı.';
      case 500:
        return 'Sunucu hatası oluştu.';
      default:
        return 'Beklenmeyen bir hata oluştu.';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-yellow-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="flex justify-center mb-6">
            <div className="bg-amber-100 p-3 rounded-full">
              <AlertTriangle className="w-8 h-8 text-amber-600" />
            </div>
          </div>
          
          <h1 className="text-4xl font-islamic font-bold text-gray-900 mb-2">
            {error.status || 'Hata'}
          </h1>
          
          <p className="text-gray-600 mb-6">
            {getErrorMessage()}
          </p>

          <a
            href="/"
            className="inline-flex items-center justify-center bg-amber-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-amber-700 transition-colors"
          >
            Ana Sayfaya Dön
          </a>
        </div>
      </div>
    </div>
  );
}