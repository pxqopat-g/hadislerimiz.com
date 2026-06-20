import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  hadithCardStatusClasses,
  useHadithStatusContext,
} from '../../contexts/HadithStatusContext';

interface HadithCardShellProps {
  hadithId?: number;
  className?: string;
  children: React.ReactNode;
}

export function HadithCardShell({ hadithId, className = '', children }: HadithCardShellProps) {
  const { user } = useAuth();
  const statusCtx = useHadithStatusContext();

  const statusClass =
    user && hadithId && statusCtx
      ? hadithCardStatusClasses(statusCtx.getStatus(hadithId))
      : '';

  return (
    <div className={`${statusClass} ${className}`.trim()}>{children}</div>
  );
}
