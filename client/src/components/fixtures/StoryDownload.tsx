import { forwardRef } from 'react';
import { Fixture } from '@shared/types';
import { getFlagUrl, getIsoCode } from '../../utils/flagUtils';
import { format12h, shortDate } from '../../utils/timeUtils';
import { cityWithCountry } from '../../lib/timezone';
import { STAGE_LABELS } from '../../utils/constants';

interface Props {
  teamName: string;
  fixtures: Fixture[];
  offsetMin: number;
}

/**
 * Fixed 1080x1920 (9:16 story format) export canvas, rendered off-screen
 * while a download is in progress and captured with html-to-image.
 * Always dark — story exports look premium on any feed.
 */
const StoryDownload = forwardRef<HTMLDivElement, Props>(
  ({ teamName, fixtures, offsetMin }, ref) => {
    const shown = fixtures.slice(0, 5); // 9:16 fits ~5 fixture blocks comfortably

    return (
      // Outer wrapper hides the canvas off-screen. The ref target itself must
      // stay statically positioned — html-to-image clones the node with its
      // inline styles, and a fixed -9999px offset would paint outside the canvas.
      <div style={{ position: 'fixed', left: '-9999px', top: 0, zIndex: -1 }} aria-hidden="true">
      <div
        ref={ref}
        style={{
          width: '1080px',
          height: '1920px',
          padding: '60px 48px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(212,175,55,0.10) 0%, transparent 55%), #0a0a0f',
          fontFamily: "'Urbanist', system-ui, sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
          paddingTop: 24, paddingBottom: 16 }}>
          <img
            src={getFlagUrl(teamName, 'w160')}
            alt={teamName}
            crossOrigin="anonymous"
            style={{ width: 128, height: 84, borderRadius: 14, objectFit: 'cover',
              boxShadow: '0 16px 48px rgba(0,0,0,0.6)', marginBottom: 28,
              border: '1px solid rgba(255,255,255,0.15)' }}
          />
          <h1 style={{ fontSize: 64, fontWeight: 400, color: '#ffffff', margin: 0,
            letterSpacing: '0.01em', fontFamily: "'Anton', 'Urbanist', sans-serif",
            textTransform: 'uppercase' }}>
            {teamName}
          </h1>
          <p style={{ fontSize: 20, color: '#d4af37', marginTop: 10, letterSpacing: '0.25em',
            textTransform: 'uppercase', fontWeight: 700 }}>
            FIFA World Cup 2026
          </p>
          <p style={{ fontSize: 17, color: 'rgba(255,255,255,0.6)', marginTop: 6 }}>
            Fixture Schedule
          </p>
        </div>

        {/* Divider */}
        <div style={{ width: '100%', height: 1, margin: '24px 0',
          background: 'linear-gradient(90deg, transparent, rgba(212,175,55,0.5), transparent)' }} />

        {/* Fixtures */}
        <div style={{ flex: 1, width: '100%', overflow: 'hidden', padding: '0 32px' }}>
          {shown.map((match, i) => {
            const homeIso = getIsoCode(match.home_team_name);
            const awayIso = getIsoCode(match.away_team_name);
            const t = match.match_date ? format12h(match.match_date, offsetMin) : null;
            const dateStr = match.match_date
              ? shortDate(match.match_date, offsetMin)
              : 'TBD';
            const label = match.stage === 'group'
              ? `GROUP ${match.group_name}`
              : (STAGE_LABELS[match.stage] || '').toUpperCase();

            return (
              <div key={match.id} style={{ marginBottom: 36 }}>
                <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.5)',
                  letterSpacing: '0.12em', margin: '0 0 14px', fontWeight: 600 }}>
                  MATCH #{match.match_number ?? i + 1} • {label}
                </p>

                <div style={{ display: 'flex', alignItems: 'center',
                  justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', flexDirection: 'column',
                    alignItems: 'center', flex: 1 }}>
                    {homeIso ? (
                      <img src={getFlagUrl(match.home_team_name, 'w80')} alt=""
                        crossOrigin="anonymous"
                        style={{ width: 64, height: 44, borderRadius: 10, objectFit: 'cover',
                          marginBottom: 10, border: '1px solid rgba(255,255,255,0.12)' }} />
                    ) : (
                      <div style={{ width: 64, height: 44, borderRadius: 10, marginBottom: 10,
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px dashed rgba(255,255,255,0.2)' }} />
                    )}
                    <span style={{ fontSize: 21, fontWeight: 700, color: '#ffffff',
                      textAlign: 'center' }}>
                      {match.home_team_name}
                    </span>
                  </div>

                  <span style={{ fontSize: 30, fontWeight: 900,
                    color: 'rgba(255,255,255,0.85)', padding: '0 18px' }}>
                    VS
                  </span>

                  <div style={{ display: 'flex', flexDirection: 'column',
                    alignItems: 'center', flex: 1 }}>
                    {awayIso ? (
                      <img src={getFlagUrl(match.away_team_name, 'w80')} alt=""
                        crossOrigin="anonymous"
                        style={{ width: 64, height: 44, borderRadius: 10, objectFit: 'cover',
                          marginBottom: 10, border: '1px solid rgba(255,255,255,0.12)' }} />
                    ) : (
                      <div style={{ width: 64, height: 44, borderRadius: 10, marginBottom: 10,
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px dashed rgba(255,255,255,0.2)' }} />
                    )}
                    <span style={{ fontSize: 21, fontWeight: 700, color: '#ffffff',
                      textAlign: 'center' }}>
                      {match.away_team_name}
                    </span>
                  </div>
                </div>

                <div style={{ textAlign: 'center', marginTop: 18 }}>
                  <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.8)', margin: 0 }}>
                    {dateStr}
                  </p>
                  <p style={{ fontSize: 25, fontWeight: 800, color: '#d4af37',
                    margin: '6px 0 0' }}>
                    {t ? `${t.time} ${t.meridiem}` : 'TBD'}
                  </p>
                  {match.venue && (
                    <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.4)',
                      margin: '6px 0 0' }}>
                      {match.venue}{match.city ? `, ${cityWithCountry(match.city)}` : ''}
                    </p>
                  )}
                </div>

                {i < shown.length - 1 && (
                  <div style={{ width: '100%', height: 1,
                    background: 'rgba(255,255,255,0.10)', marginTop: 32 }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{ textAlign: 'center', paddingBottom: 24 }}>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.3)', margin: 0 }}>
            Generated {new Date().toLocaleDateString()} • worldcup2026.app
          </p>
        </div>
      </div>
      </div>
    );
  }
);

StoryDownload.displayName = 'StoryDownload';
export default StoryDownload;
