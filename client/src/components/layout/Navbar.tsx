import { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Calendar, Trophy, Sun, Moon, Menu, X } from 'lucide-react';
import TimezoneSelector from '../fixtures/TimezoneSelector';
import { useTimezone } from '../../hooks/useTimezone';
import { useTheme } from '../../hooks/useTheme';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { timezone, setTimezone } = useTimezone();
  const { theme, toggle: toggleTheme } = useTheme();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menu on route change
  useEffect(() => { setMobileOpen(false); }, []);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
     transition-all duration-200 select-none
     ${isActive
       ? 'text-[var(--text-primary)] bg-white/5'
       : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'}`;

  return (
    <>
      <nav
        className="sticky top-0 z-50 border-b transition-all duration-300"
        style={{
          background: scrolled ? 'var(--nav-bg-scrolled)' : 'var(--nav-bg)',
          borderColor: scrolled ? 'var(--nav-border-scrolled)' : 'var(--nav-border)',
          backdropFilter: scrolled ? 'blur(60px) saturate(200%)' : 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: scrolled ? 'blur(60px) saturate(200%)' : 'blur(20px) saturate(180%)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/fixtures" className="flex items-center gap-3 group shrink-0">
            <img
              src={theme === 'dark'
                ? '/assets/logo/fifa_trophy_dark.png'
                : '/assets/logo/fifa_trophy_light.png'}
              alt="FIFA World Cup Trophy"
              className="h-9 sm:h-10 w-auto object-contain transition-transform duration-300
                group-hover:scale-105 drop-shadow-[0_2px_8px_rgba(212,175,55,0.35)]"
            />
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] font-semibold tracking-[0.2em] uppercase"
                style={{ color: 'var(--text-secondary)' }}>
                FIFA World Cup
              </span>
              <span className="text-xl font-black tracking-tight"
                style={{ color: 'var(--text-primary)' }}>
                2026
              </span>
            </div>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden sm:flex items-center gap-1">
            <NavLink to="/fixtures" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <Calendar size={15} />
                  <span>Fixtures</span>
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-10 rounded-full"
                      style={{ background: 'var(--accent-gold)', boxShadow: '0 0 8px var(--accent-gold)' }}
                    />
                  )}
                </>
              )}
            </NavLink>

            <NavLink to="/wallchart" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <Trophy size={15} />
                  <span>Wall Chart</span>
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-10 rounded-full"
                      style={{ background: 'var(--accent-gold)', boxShadow: '0 0 8px var(--accent-gold)' }}
                    />
                  )}
                </>
              )}
            </NavLink>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200
                hover:bg-white/10 active:scale-95"
              style={{ color: 'var(--text-secondary)' }}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Timezone — desktop only */}
            <div className="hidden sm:block">
              <TimezoneSelector value={timezone} onChange={setTimezone} compact />
            </div>

            {/* Hamburger — mobile only */}
            <button
              onClick={() => setMobileOpen(v => !v)}
              aria-label="Toggle menu"
              className="sm:hidden w-9 h-9 rounded-xl flex items-center justify-center transition-all
                hover:bg-white/10 active:scale-95"
              style={{ color: 'var(--text-secondary)' }}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        {mobileOpen && (
          <div
            className="sm:hidden border-t px-4 py-4 flex flex-col gap-2"
            style={{ borderColor: 'var(--nav-border-scrolled)', background: 'var(--nav-bg-scrolled)' }}
          >
            <NavLink
              to="/fixtures"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all
                 ${isActive
                   ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                   : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'}`
              }
            >
              <Calendar size={16} />
              Fixtures
            </NavLink>

            <NavLink
              to="/wallchart"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all
                 ${isActive
                   ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                   : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'}`
              }
            >
              <Trophy size={16} />
              Wall Chart
            </NavLink>

            <div className="pt-2 border-t" style={{ borderColor: 'var(--border-glass)' }}>
              <TimezoneSelector value={timezone} onChange={setTimezone} compact />
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
