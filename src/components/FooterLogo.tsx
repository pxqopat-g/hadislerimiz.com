import React from 'react';

export function FooterLogo() {
  return (
    <div className="relative w-32 h-32 mx-auto mb-6">
      {/* Semi-transparent white background */}
      <div className="absolute inset-0 bg-white opacity-50 rounded-full"></div>
      
      {/* Logo image */}
      <img
        src="/pictures/logos/logokucuk.png"
        alt="Hadislerimiz Logo"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-contain p-4"
      />
    </div>
  );
}