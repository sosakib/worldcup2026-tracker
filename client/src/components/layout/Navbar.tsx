import { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Sun, Moon, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import TimezoneSelector from '../fixtures/TimezoneSelector';
import { useTheme } from '../../hooks/useTheme';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggle: toggleTheme } = useTheme();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `nav-link select-none ${isActive ? 'active' : ''}`;

  return (
    <nav
      className="sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300"
      style={{
        background: scrolled ? 'var(--nav-bg-scrolled)' : 'var(--nav-bg)',
        borderColor: scrolled ? 'var(--nav-border-scrolled)' : 'var(--nav-border)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        boxShadow: scrolled ? '0 4px 20px rgba(0,0,0,0.15)' : 'none',
      }}
    >
      <div
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between
          transition-[height] duration-300"
        style={{ height: scrolled ? 60 : undefined }}
      >
        <div className={`flex items-center justify-between w-full transition-[height] duration-300
          ${scrolled ? 'h-[60px]' : 'h-[60px] lg:h-[72px]'}`}>

          {/* Logo */}
          <Link to="/fixtures" className="flex items-center gap-3 group shrink-0">
            <img
              src={theme === 'dark'
                ? '/assets/logo/fifa_trophy_dark.png'
                : '/assets/logo/fifa_trophy_light.png'}
              alt="FIFA World Cup Trophy"
              className={`w-auto object-contain transition-[transform,height] duration-300
                group-hover:scale-105 drop-shadow-[0_2px_8px_rgba(212,175,55,0.35)]
                ${scrolled ? 'h-8' : 'h-9 lg:h-11'}`}
            />
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] font-semibold tracking-[0.2em] uppercase"
                style={{ color: 'var(--text-secondary)' }}>
                FIFA World Cup
              </span>
              <span className="font-display text-[22px] leading-none tracking-[0.01em]"
                style={{ color: 'var(--text-primary)' }}>
                2026
              </span>
            </div>
          </Link>

          {/* Desktop nav links — text only, gold underline */}
          <div className="hidden sm:flex items-center gap-8">
            <NavLink to="/fixtures" className={navLinkClass}>Fixtures</NavLink>
            <NavLink to="/results" className={navLinkClass}>Results</NavLink>
            <NavLink to="/wallchart" className={navLinkClass}>Wall Chart</NavLink>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Theme toggle - icon crossfades so the state change never snaps */}
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-200
                hover:bg-white/10 active:scale-[0.96]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ opacity: 0, rotate: -30 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  exit={{ opacity: 0, rotate: 30 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  className="flex"
                >
                  {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                </motion.span>
              </AnimatePresence>
            </button>

            {/* Timezone — desktop only */}
            <div className="hidden sm:block">
              <TimezoneSelector compact />
            </div>

            {/* Hamburger — mobile only, rotates between states */}
            <button
              onClick={() => setMobileOpen(v => !v)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              className="sm:hidden w-11 h-11 rounded-xl flex items-center justify-center transition-colors
                hover:bg-white/10 active:scale-[0.96]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <motion.span
                key={mobileOpen ? 'x' : 'menu'}
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="flex"
              >
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </motion.span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile dropdown — glass panel, 48px touch targets */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="sm:hidden border-t overflow-hidden"
            style={{ borderColor: 'var(--nav-border-scrolled)', background: 'var(--nav-bg-scrolled)',
              backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}
          >
            <div className="px-4 py-4 flex flex-col gap-2">
              <NavLink
                to="/fixtures"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center min-h-[48px] px-4 rounded-xl text-sm font-semibold transition-colors
                   ${isActive
                     ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                     : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'}`
                }
              >
                Fixtures
              </NavLink>

              <NavLink
                to="/results"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center min-h-[48px] px-4 rounded-xl text-sm font-semibold transition-colors
                   ${isActive
                     ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                     : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'}`
                }
              >
                Results
              </NavLink>

              <NavLink
                to="/wallchart"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center min-h-[48px] px-4 rounded-xl text-sm font-semibold transition-colors
                   ${isActive
                     ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                     : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'}`
                }
              >
                Wall Chart
              </NavLink>

              <div className="pt-3 mt-1 border-t flex items-center min-h-[48px]"
                style={{ borderColor: 'var(--border-glass)' }}>
                <TimezoneSelector compact />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
