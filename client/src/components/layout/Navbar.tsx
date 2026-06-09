import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Calendar, Trophy } from 'lucide-react';
import TimezoneSelector from '../fixtures/TimezoneSelector';
import { useTimezone } from '../../hooks/useTimezone';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { timezone, setTimezone } = useTimezone();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      className={`sticky top-0 z-50 border-b transition-all duration-300 ${
        scrolled
          ? 'border-white/10 bg-[rgba(10,10,15,0.92)]'
          : 'border-white/5 bg-[rgba(10,10,15,0.75)]'
      }`}
      style={{
        backdropFilter: scrolled ? 'blur(60px) saturate(200%)' : 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: scrolled ? 'blur(60px) saturate(200%)' : 'blur(20px) saturate(180%)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">

        {/* Wordmark */}
        <NavLink to="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center
            bg-gradient-to-br from-[rgba(212,175,55,0.3)] to-[rgba(212,175,55,0.05)]
            border border-[rgba(212,175,55,0.3)]">
            <Trophy size={16} className="text-[#d4af37]" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#d4af37] opacity-80">
              FIFA World Cup
            </span>
            <span className="text-xl font-black tracking-tight text-gradient-gold">
              2026
            </span>
          </div>
        </NavLink>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          <NavLink
            to="/fixtures"
            className={({ isActive }) =>
              `relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
               transition-all duration-200 select-none
               ${isActive
                 ? 'text-white bg-white/5'
                 : 'text-[#a0a0b0] hover:text-white hover:bg-white/5'}`
            }
          >
            {({ isActive }) => (
              <>
                <Calendar size={15} />
                <span className="hidden sm:inline">Fixtures</span>
                {isActive && (
                  <span
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] w-10 rounded-full"
                    style={{ background: 'var(--accent-gold)', boxShadow: '0 0 8px var(--accent-gold)' }}
                  />
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to="/wallchart"
            className={({ isActive }) =>
              `relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
               transition-all duration-200 select-none
               ${isActive
                 ? 'text-white bg-white/5'
                 : 'text-[#a0a0b0] hover:text-white hover:bg-white/5'}`
            }
          >
            {({ isActive }) => (
              <>
                <Trophy size={15} />
                <span className="hidden sm:inline">Wall Chart</span>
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

        {/* Right: Timezone selector */}
        <div className="shrink-0 hidden sm:block">
          <TimezoneSelector value={timezone} onChange={setTimezone} compact />
        </div>
      </div>
    </nav>
  );
}
