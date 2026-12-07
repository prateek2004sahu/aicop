'use client';

import React, { useMemo, useState } from 'react';

export interface PieSliceItem {
  key: string;
  label: string;
  value: number;
  color: string;
}

export interface TrendPoint {
  key: string;
  label: string;
  incidents: number;
  resolved: number;
  operations: number;
}

export interface OfficerWorkloadItem {
  id: number;
  userCode: string;
  fullName: string;
  rankTitle: string | null;
  policeStationName: string | null;
  isActive: boolean;
  assignedIncidents: number;
  activeIncidents: number;
  resolvedIncidents: number;
  operationsLed: number;
  activeOperations: number;
  totalLoad: number;
  loadLevel: 'High' | 'Moderate' | 'Light';
}

export interface VerticalBarItem {
  key: string;
  label: string;
  value: number;
  color: string;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeRingSlice(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, endAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';

  if (innerR <= 0) {
    return [
      'M', cx, cy,
      'L', outerStart.x, outerStart.y,
      'A', outerR, outerR, 0, largeArc, 0, outerEnd.x, outerEnd.y,
      'Z',
    ].join(' ');
  }

  const innerStart = polarToCartesian(cx, cy, innerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, startAngle);
  return [
    'M', outerStart.x, outerStart.y,
    'A', outerR, outerR, 0, largeArc, 0, outerEnd.x, outerEnd.y,
    'L', innerEnd.x, innerEnd.y,
    'A', innerR, innerR, 0, largeArc, 1, innerStart.x, innerStart.y,
    'Z',
  ].join(' ');
}

export function PieDonutChart({
  slices,
  mode = 'donut',
  centerCaption = 'Total',
  size = 172,
  onSelectSlice,
}: {
  slices: PieSliceItem[];
  mode?: 'pie' | 'donut';
  centerCaption?: string;
  size?: number;
  onSelectSlice?: (key: string) => void;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const total = useMemo(() => slices.reduce((sum, s) => sum + s.value, 0), [slices]);
  const nonZero = useMemo(() => slices.filter((s) => s.value > 0), [slices]);

  const cx = 90;
  const cy = 90;
  const outerR = 78;
  const innerR = mode === 'donut' ? 48 : 0;

  let currentAngle = 0;
  const arcs = nonZero.map((slice) => {
    const sweep = total > 0 ? (slice.value / total) * 360 : 0;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    currentAngle = endAngle;
    return {
      ...slice,
      startAngle,
      endAngle,
      pct: total > 0 ? Math.round((slice.value / total) * 100) : 0,
    };
  });

  const activeSlice = arcs.find((a) => a.key === hoveredKey) || null;

  return (
    <div className="aicop-chart-pie-wrap">
      <svg
        width={size}
        height={size}
        viewBox="0 0 180 180"
        className="aicop-chart-pie-svg"
        role="img"
        aria-label="Distribution chart"
      >
        {total === 0 ? (
          mode === 'donut' ? (
            <circle cx={cx} cy={cy} r={(outerR + innerR) / 2} fill="none" stroke="#E2E8F0" strokeWidth={outerR - innerR} />
          ) : (
            <circle cx={cx} cy={cy} r={outerR} fill="#E2E8F0" />
          )
        ) : arcs.length === 1 ? (
          mode === 'donut' ? (
            <circle
              cx={cx}
              cy={cy}
              r={(outerR + innerR) / 2}
              fill="none"
              stroke={arcs[0].color}
              strokeWidth={outerR - innerR}
              className="aicop-chart-slice"
              onMouseEnter={() => setHoveredKey(arcs[0].key)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={() => onSelectSlice?.(arcs[0].key)}
            />
          ) : (
            <circle
              cx={cx}
              cy={cy}
              r={outerR}
              fill={arcs[0].color}
              className="aicop-chart-slice"
              onMouseEnter={() => setHoveredKey(arcs[0].key)}
              onMouseLeave={() => setHoveredKey(null)}
              onClick={() => onSelectSlice?.(arcs[0].key)}
            />
          )
        ) : (
          arcs.map((arc) => {
            const isHovered = hoveredKey === arc.key;
            return (
              <path
                key={arc.key}
                d={describeRingSlice(cx, cy, isHovered ? outerR + 4 : outerR, innerR, arc.startAngle, arc.endAngle)}
                fill={arc.color}
                stroke="#FFFFFF"
                strokeWidth={2}
                className="aicop-chart-slice"
                style={{ opacity: hoveredKey && !isHovered ? 0.65 : 1 }}
                onMouseEnter={() => setHoveredKey(arc.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={() => onSelectSlice?.(arc.key)}
              />
            );
          })
        )}

        {mode === 'donut' && (
          <g pointerEvents="none">
            <text x={cx} y={cy - 2} textAnchor="middle" className="aicop-chart-center-num">
              {activeSlice ? activeSlice.value : total}
            </text>
            <text x={cx} y={cy + 16} textAnchor="middle" className="aicop-chart-center-sub">
              {activeSlice ? `${activeSlice.label} (${activeSlice.pct}%)` : centerCaption}
            </text>
          </g>
        )}
      </svg>

      {mode === 'pie' && activeSlice && (
        <div className="aicop-chart-pie-hover-pill">
          <strong>{activeSlice.label}:</strong> {activeSlice.value} ({activeSlice.pct}%)
        </div>
      )}
    </div>
  );
}

export function ActivityTrendChart({
  data,
  chartType = 'bar',
}: {
  data: TrendPoint[];
  chartType?: 'bar' | 'line';
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 560;
  const height = 228;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = useMemo(() => {
    const peak = Math.max(
      1,
      ...data.flatMap((d) => [d.incidents, d.resolved, d.operations])
    );
    return peak <= 4 ? 4 : Math.ceil(peak * 1.15);
  }, [data]);

  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const slotW = data.length > 0 ? plotW / data.length : plotW;
  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  const getY = (v: number) => padTop + plotH - (v / maxVal) * plotH;

  const buildPolyline = (getter: (d: TrendPoint) => number) =>
    data
      .map((d, i) => {
        const x = padLeft + i * slotW + slotW / 2;
        const y = getY(getter(d));
        return `${x},${y}`;
      })
      .join(' ');

  const buildArea = (getter: (d: TrendPoint) => number) => {
    if (data.length === 0) return '';
    const baseline = padTop + plotH;
    const pts = data.map((d, i) => ({
      x: padLeft + i * slotW + slotW / 2,
      y: getY(getter(d)),
    }));
    return [
      `M ${pts[0].x} ${baseline}`,
      ...pts.map((p) => `L ${p.x} ${p.y}`),
      `L ${pts[pts.length - 1].x} ${baseline}`,
      'Z',
    ].join(' ');
  };

  return (
    <div className="aicop-trend-wrap">
      <div className="aicop-trend-legend-row">
        <div className="aicop-trend-legend">
          <span className="aicop-trend-dot dot-incidents">
            <i />
            Incidents
          </span>
          <span className="aicop-trend-dot dot-resolved">
            <i />
            Resolved
          </span>
          <span className="aicop-trend-dot dot-operations">
            <i />
            Operations
          </span>
        </div>
        <div className="aicop-trend-readout aicop-dash-mono">
          {hovered
            ? `${hovered.label}: ${hovered.incidents} Inc · ${hovered.resolved} Res · ${hovered.operations} Ops`
            : 'Hover period to inspect'}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="aicop-trend-svg"
        role="img"
        aria-label="Weekly and monthly activity chart"
      >
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray={tick === 0 ? undefined : '4 4'}
                strokeWidth="1"
              />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" className="aicop-chart-axis-text">
                {tick}
              </text>
            </g>
          );
        })}

        {chartType === 'bar' ? (
          data.map((pt, idx) => {
            const x0 = padLeft + idx * slotW;
            const barGroupW = Math.min(38, slotW * 0.68);
            const barW = Math.max(5, (barGroupW - 4) / 3);
            const groupStart = x0 + (slotW - barGroupW) / 2;
            const isActive = hoverIdx === idx;

            const bars = [
              { val: pt.incidents, color: '#4F7DF3' },
              { val: pt.resolved, color: '#10B981' },
              { val: pt.operations, color: '#F59E0B' },
            ];

            return (
              <g
                key={pt.key}
                className="aicop-trend-col"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              >
                <rect
                  x={x0 + 2}
                  y={padTop}
                  width={Math.max(0, slotW - 4)}
                  height={plotH}
                  rx="6"
                  fill={isActive ? 'rgba(79, 125, 243, 0.07)' : 'transparent'}
                />
                {bars.map((b, bi) => {
                  const bh = Math.max(b.val > 0 ? 4 : 0, (b.val / maxVal) * plotH);
                  const bx = groupStart + bi * (barW + 2);
                  const by = padTop + plotH - bh;
                  return (
                    <rect
                      key={bi}
                      x={bx}
                      y={by}
                      width={barW}
                      height={bh}
                      rx="3"
                      fill={b.color}
                      opacity={hoverIdx !== null && !isActive ? 0.6 : 0.95}
                    />
                  );
                })}
                <text
                  x={x0 + slotW / 2}
                  y={height - 10}
                  textAnchor="middle"
                  className={`aicop-chart-axis-text ${isActive ? 'active' : ''}`}
                >
                  {pt.label}
                </text>
              </g>
            );
          })
        ) : (
          <>
            <path d={buildArea((d) => d.incidents)} fill="rgba(79, 125, 243, 0.12)" />
            <polyline
              fill="none"
              stroke="#4F7DF3"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={buildPolyline((d) => d.incidents)}
            />
            <polyline
              fill="none"
              stroke="#10B981"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={buildPolyline((d) => d.resolved)}
            />
            <polyline
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={buildPolyline((d) => d.operations)}
            />

            {data.map((pt, idx) => {
              const x = padLeft + idx * slotW + slotW / 2;
              const isActive = hoverIdx === idx;
              return (
                <g
                  key={pt.key}
                  className="aicop-trend-col"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                >
                  <rect
                    x={padLeft + idx * slotW}
                    y={padTop}
                    width={slotW}
                    height={plotH}
                    fill="transparent"
                  />
                  {isActive && (
                    <line
                      x1={x}
                      y1={padTop}
                      x2={x}
                      y2={padTop + plotH}
                      stroke="#CBD5E1"
                      strokeDasharray="3 3"
                    />
                  )}
                  <circle cx={x} cy={getY(pt.incidents)} r={isActive ? 5 : 3.5} fill="#4F7DF3" stroke="#FFF" strokeWidth="1.5" />
                  <circle cx={x} cy={getY(pt.resolved)} r={isActive ? 5 : 3.5} fill="#10B981" stroke="#FFF" strokeWidth="1.5" />
                  <circle cx={x} cy={getY(pt.operations)} r={isActive ? 5 : 3.5} fill="#F59E0B" stroke="#FFF" strokeWidth="1.5" />
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    className={`aicop-chart-axis-text ${isActive ? 'active' : ''}`}
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </>
        )}
      </svg>
    </div>
  );
}

export function VerticalBarChart({
  items,
  height = 205,
  onSelectBar,
}: {
  items: VerticalBarItem[];
  height?: number;
  onSelectBar?: (key: string) => void;
}) {
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const maxVal = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="aicop-vbar-wrap" style={{ minHeight: `${height}px` }}>
      {items.length === 0 ? (
        <div className="aicop-chart-empty">No data available in selected scope.</div>
      ) : (
        <div className="aicop-vbar-grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {items.map((item) => {
            const pct = Math.max(item.value > 0 ? 8 : 2, Math.round((item.value / maxVal) * 100));
            const isHovered = hoverKey === item.key;
            return (
              <div
                key={item.key}
                className={`aicop-vbar-col ${onSelectBar ? 'clickable' : ''} ${isHovered ? 'hovered' : ''}`}
                onMouseEnter={() => setHoverKey(item.key)}
                onMouseLeave={() => setHoverKey(null)}
                onClick={() => onSelectBar?.(item.key)}
              >
                <span className="aicop-vbar-val aicop-dash-mono">{item.value}</span>
                <div className="aicop-vbar-track">
                  <div
                    className="aicop-vbar-fill"
                    style={{
                      height: `${pct}%`,
                      background: item.color,
                    }}
                  />
                </div>
                <span className="aicop-vbar-label" title={item.label}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function RadialGauge({
  label,
  value,
  max,
  color,
  subtitle,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  subtitle: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const r = 34;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="aicop-gauge-card">
      <svg width="86" height="86" viewBox="0 0 86 86" className="aicop-gauge-svg">
        <circle cx="43" cy="43" r={r} fill="none" stroke="#E2E8F0" strokeWidth="8" />
        <circle
          cx="43"
          cy="43"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 43 43)"
          style={{ transition: 'stroke-dashoffset 0.4s ease' }}
        />
        <text x="43" y="47" textAnchor="middle" className="aicop-gauge-pct">
          {pct}%
        </text>
      </svg>
      <div className="aicop-gauge-info">
        <span className="aicop-gauge-label">{label}</span>
        <strong className="aicop-gauge-sub aicop-dash-mono">{subtitle}</strong>
      </div>
    </div>
  );
}

export function OfficerWorkloadView({
  officers,
  viewMode = 'chart',
}: {
  officers: OfficerWorkloadItem[];
  viewMode?: 'chart' | 'table';
}) {
  const maxLoad = Math.max(1, ...officers.map((o) => o.totalLoad));

  if (officers.length === 0) {
    return <div className="aicop-chart-empty">No police officers found in the selected jurisdiction.</div>;
  }

  if (viewMode === 'table') {
    return (
      <div className="aicop-workload-table-wrap">
        <table className="aicop-workload-table">
          <thead>
            <tr>
              <th>Officer</th>
              <th>Station</th>
              <th>Active Inc.</th>
              <th>Resolved</th>
              <th>Ops Led</th>
              <th>Load</th>
            </tr>
          </thead>
          <tbody>
            {officers.map((ofc) => (
              <tr key={ofc.id}>
                <td>
                  <div className="aicop-workload-name">{ofc.fullName}</div>
                  <div className="aicop-workload-rank">{ofc.rankTitle || ofc.userCode}</div>
                </td>
                <td>{ofc.policeStationName || 'HQ / Division'}</td>
                <td className="aicop-dash-mono">{ofc.activeIncidents}</td>
                <td className="aicop-dash-mono">{ofc.resolvedIncidents}</td>
                <td className="aicop-dash-mono">{ofc.operationsLed}</td>
                <td>
                  <span className={`aicop-load-badge load-${ofc.loadLevel.toLowerCase()}`}>
                    {ofc.loadLevel}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="aicop-workload-wrap">
      <div className="aicop-trend-legend" style={{ marginBottom: '0.65rem' }}>
        <span className="aicop-trend-dot dot-workload-inc">
          <i />
          Active Incidents
        </span>
        <span className="aicop-trend-dot dot-workload-ops">
          <i />
          Operations Led
        </span>
        <span className="aicop-trend-dot dot-workload-res">
          <i />
          Resolved Incidents
        </span>
      </div>

      <ul className="aicop-workload-list">
        {officers.map((ofc) => {
          const activeIncPct = (ofc.activeIncidents / maxLoad) * 100;
          const opsPct = (ofc.operationsLed / maxLoad) * 100;
          const resPct = (ofc.resolvedIncidents / maxLoad) * 100;

          return (
            <li key={ofc.id} className="aicop-workload-row">
              <div className="aicop-workload-meta">
                <div>
                  <span className="aicop-workload-name">{ofc.fullName}</span>
                  <span className="aicop-workload-sub">
                    {ofc.rankTitle || ofc.userCode}
                    {ofc.policeStationName ? ` · ${ofc.policeStationName}` : ''}
                  </span>
                </div>
                <div className="aicop-workload-right">
                  <span className={`aicop-load-badge load-${ofc.loadLevel.toLowerCase()}`}>
                    {ofc.loadLevel}
                  </span>
                  <strong className="aicop-dash-mono aicop-workload-count">{ofc.totalLoad}</strong>
                </div>
              </div>
              <div
                className="aicop-workload-track"
                title={`${ofc.fullName}: ${ofc.activeIncidents} active incidents, ${ofc.operationsLed} operations, ${ofc.resolvedIncidents} resolved`}
              >
                {ofc.activeIncidents > 0 && (
                  <div className="aicop-workload-seg seg-inc" style={{ width: `${activeIncPct}%` }} />
                )}
                {ofc.operationsLed > 0 && (
                  <div className="aicop-workload-seg seg-ops" style={{ width: `${opsPct}%` }} />
                )}
                {ofc.resolvedIncidents > 0 && (
                  <div className="aicop-workload-seg seg-res" style={{ width: `${resPct}%` }} />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
