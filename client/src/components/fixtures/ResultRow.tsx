import { Link } from 'react-router-dom';
import { Fixture } from '@shared/types';
import { getFlagUrl, getIsoCode } from '../../utils/flagUtils';

export default function ResultRow({ fixture }: { fixture: Fixture }) {
  const homeIso = getIsoCode(fixture.home_team_name);
  const awayIso = getIsoCode(fixture.away_team_name);
  // No fabricated results: until a data sync writes real scores, show a gap
  const hasResult = fixture.home_score != null && fixture.away_score != null;

  return (
    <Link
      to={`/match/${fixture.id}`}
      className="flex items-center gap-3 px-4 py-3 rounded-xl transition-colors
        border border-[var(--border-glass)] bg-[var(--bg-glass)]
        hover:border-[var(--border-gold)] hover:bg-[var(--bg-glass-strong)]"
    >
      <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
        <span className="text-sm font-semibold truncate text-right"
          style={{ color: 'var(--text-primary)' }}>
          {fixture.home_team_name}
        </span>
        {homeIso && (
          <img src={getFlagUrl(fixture.home_team_name, 'w40')} alt=""
            className="w-6 h-4 rounded-sm object-cover shrink-0 border border-white/10" />
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0 px-2">
        {hasResult ? (
          <>
            <span className="font-black text-base tabular tracking-tight text-gold">
              {fixture.home_score}
            </span>
            <span className="text-xs font-light" style={{ color: 'var(--text-muted)' }}>:</span>
            <span className="font-black text-base tabular tracking-tight text-gold">
              {fixture.away_score}
            </span>
          </>
        ) : (
          <span className="font-black text-base tabular tracking-tight"
            style={{ color: 'var(--text-muted)' }}>
            &ndash;:&ndash;
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 flex-1 min-w-0">
        {awayIso && (
          <img src={getFlagUrl(fixture.away_team_name, 'w40')} alt=""
            className="w-6 h-4 rounded-sm object-cover shrink-0 border border-white/10" />
        )}
        <span className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
          {fixture.away_team_name}
        </span>
      </div>

      <span className="text-[10px] font-bold tracking-widest uppercase shrink-0 px-2 py-0.5 rounded-full"
        style={{ color: 'var(--text-muted)', border: '1px solid var(--border-glass)' }}>
        FT
      </span>
    </Link>
  );
}
