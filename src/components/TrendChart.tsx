import type { MetricCell } from '../services/types';
import { formatMonth } from '../lib/format';
import { hiddenLabel, isVisible, suppressionExplainer } from '../lib/suppression';

interface Point {
  month: string;
  active: MetricCell;
}

/**
 * Six-month active enrolment as simple bars. Hidden months are drawn as an outlined
 * placeholder labelled "Hidden", never as zero.
 */
export function TrendChart({ points, minCohortSize, title = 'Active Warriors by month' }: { points: Point[]; minCohortSize: number; title?: string }) {
  if (!points.length) return null;
  const width = 560;
  const height = 200;
  const pad = { top: 16, right: 8, bottom: 28, left: 8 };
  const values = points.map((p) => (isVisible(p.active) ? p.active.value : 0));
  const max = Math.max(1, ...values);
  const slot = (width - pad.left - pad.right) / points.length;
  const barWidth = Math.min(48, slot * 0.6);
  const plotHeight = height - pad.top - pad.bottom;
  const anyHidden = points.some((p) => !isVisible(p.active));

  return (
    <figure>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby="trend-title trend-desc" className="h-auto w-full">
        <title id="trend-title">{title}</title>
        <desc id="trend-desc">
          {points
            .map((p) => `${formatMonth(p.month)}: ${isVisible(p.active) ? p.active.value : hiddenLabel(minCohortSize)}`)
            .join('. ')}
        </desc>
        <line x1={pad.left} x2={width - pad.right} y1={height - pad.bottom} y2={height - pad.bottom} stroke="#e1e7ef" />
        {points.map((p, index) => {
          const x = pad.left + slot * index + (slot - barWidth) / 2;
          const visible = isVisible(p.active);
          const value = visible ? p.active.value ?? 0 : 0;
          const barHeight = visible ? Math.max(value > 0 ? 2 : 0, (value / max) * plotHeight) : plotHeight * 0.35;
          const y = height - pad.bottom - barHeight;
          return (
            <g key={p.month}>
              {visible ? (
                <rect x={x} y={y} width={barWidth} height={barHeight} rx={4} fill="#427160" />
              ) : (
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx={4}
                  fill="#f8fafc"
                  stroke="#65758b"
                  strokeDasharray="4 3"
                />
              )}
              <text x={x + barWidth / 2} y={y - 4} textAnchor="middle" fontSize="11" fill={visible ? '#344256' : '#65758b'}>
                {visible ? value : 'Hidden'}
              </text>
              <text x={x + barWidth / 2} y={height - 10} textAnchor="middle" fontSize="11" fill="#65758b">
                {formatMonth(p.month)}
              </text>
            </g>
          );
        })}
      </svg>
      {anyHidden ? (
        <figcaption className="mt-2 text-xs text-anixi-muted">
          Dashed bars are hidden months. {suppressionExplainer(minCohortSize)}
        </figcaption>
      ) : null}
    </figure>
  );
}
