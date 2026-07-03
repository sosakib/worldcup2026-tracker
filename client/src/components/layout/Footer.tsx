import { Link } from 'react-router-dom';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t" style={{ borderColor: 'var(--border-glass)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">

          {/* Brand */}
          <div className="max-w-sm">
            <p className="font-display text-xl tracking-[0.02em] uppercase"
              style={{ color: 'var(--text-primary)' }}>
              World Cup 2026
            </p>
            <p className="text-xs mt-2 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Fixtures, live scores and the full knockout bracket for the
              2026 FIFA World Cup across the USA, Canada &amp; Mexico.
            </p>
          </div>

          {/* Quick links */}
          <nav className="flex flex-col" aria-label="Footer">
            <p className="text-[10px] font-semibold tracking-[0.18em] uppercase mb-1.5"
              style={{ color: 'var(--text-muted)' }}>
              Explore
            </p>
            <Link to="/fixtures" className="footer-link">Fixtures</Link>
            <Link to="/results" className="footer-link">Results</Link>
            <Link to="/wallchart" className="footer-link">Wall Chart</Link>
          </nav>
        </div>

        {/* Bottom strip */}
        <div className="mt-10 pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between
          border-t" style={{ borderColor: 'var(--border-glass)' }}>
          <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            © {year} · Unofficial fan project · Scores via{' '}
            <a href="https://github.com/openfootball/worldcup.json"
              target="_blank" rel="noopener noreferrer"
              className="footer-link !min-h-0 !inline underline-offset-2 hover:underline">
              openfootball
            </a>
          </p>
          <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            All times in your selected timezone
          </p>
        </div>
      </div>
    </footer>
  );
}
