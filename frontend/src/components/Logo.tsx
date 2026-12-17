import { Link } from 'react-router-dom';

interface LogoProps {
  light?: boolean;
  size?: 'sm' | 'md' | 'lg';
  linkTo?: string | null;
}

export default function Logo({ light = false, size = 'md', linkTo = '/' }: LogoProps) {
  const dims = { sm: 28, md: 36, lg: 44 }[size];
  const text = { sm: 'text-base', md: 'text-lg', lg: 'text-2xl' }[size];
  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg width={dims} height={dims} viewBox="0 0 48 48" aria-hidden="true">
        <rect x="3" y="3" width="42" height="42" rx="12" className={light ? 'fill-white/10' : 'fill-navy-700'} />
        {/* student node */}
        <circle cx="24" cy="15" r="4" className="fill-teal-400" />
        {/* department nodes */}
        <circle cx="11" cy="34" r="3.2" className={light ? 'fill-white/80' : 'fill-navy-200'} />
        <circle cx="24" cy="38" r="3.2" className={light ? 'fill-white/80' : 'fill-navy-200'} />
        <circle cx="37" cy="34" r="3.2" className={light ? 'fill-white/80' : 'fill-navy-200'} />
        {/* bridges */}
        <path d="M24 19v6" stroke="#5EEAD4" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M22 26l-9 5M26 26l9 5M24 26v6" stroke={light ? '#ffffff' : '#3A5F94'} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span className={`font-bold tracking-tight ${text} ${light ? 'text-white' : 'text-navy-700'}`}>
        Uni<span className="text-teal-500">Resolve</span>
      </span>
    </span>
  );
  if (!linkTo) return content;
  return (
    <Link to={linkTo} className="inline-flex items-center" aria-label="UniResolve home">
      {content}
    </Link>
  );
}
