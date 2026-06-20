import React from 'react';

export function KaabaLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="40"
      height="40"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-gray-900"
    >
      {/* Base */}
      <rect x="4" y="12" width="16" height="8" fill="#1a1a1a" />
      
      {/* Main structure */}
      <rect x="2" y="0" width="20" height="20" fill="#1a1a1a" />
      
      {/* Gold band */}
      <line x1="2" y1="3" x2="22" y2="3" stroke="#fbbf24" strokeWidth="1.5" />
      
      {/* Door outline */}
      <rect x="10" y="11" width="4" height="6" stroke="#fbbf24" strokeWidth="1" fill="none" />
    </svg>
  );
}