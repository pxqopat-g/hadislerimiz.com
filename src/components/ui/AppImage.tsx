import React from 'react';

interface AppImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  alt: string;
  decorative?: boolean;
}

export function AppImage({ alt, decorative = false, className, ...props }: AppImageProps) {
  if (decorative) {
    return <img alt="" aria-hidden="true" className={className} {...props} />;
  }
  return <img alt={alt} className={className} {...props} />;
}
