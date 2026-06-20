import { User, BookOpen, Library } from 'lucide-react';

const iconClass = 'w-3.5 h-3.5 flex-shrink-0 text-amber-600';

export function NarratorIcon({ className = iconClass }: { className?: string }) {
  return <User className={className} aria-hidden="true" />;
}

export function SourceIcon({ className = iconClass }: { className?: string }) {
  return <BookOpen className={className} aria-hidden="true" />;
}

export function BookIcon({ className = iconClass }: { className?: string }) {
  return <Library className={className} aria-hidden="true" />;
}
