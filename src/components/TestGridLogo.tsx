interface TestGridLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  markOnly?: boolean;
  className?: string;
}

export function TestGridLogo({ compact = false, markOnly = false, className = '' }: TestGridLogoProps) {
  return <span className={`tg-brand ${compact ? 'tg-brand-compact' : ''} ${markOnly ? 'tg-brand-mark' : ''} ${className}`}>
    <img src={markOnly ? '/testgrid-mark.png' : '/testgrid-logo.png'} alt="TestGrid" draggable={false} />
  </span>;
}
