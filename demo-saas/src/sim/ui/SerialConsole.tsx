import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { CloseGlyph } from "./icons";

export interface SerialSource {
  label: string;
  lines: string[];
}

export interface SerialConsoleProps {
  /** One source per board. */
  sources: SerialSource[];
  onClose(): void;
}

const MAX_POINTS = 80;
const MAX_SERIES = 6;
const SERIES_COLORS = ["#4fc3f7", "#ffd43a", "#3affb3", "#ff6b81", "#b76bff", "#ffa94d"];
const NUMERIC = /^\s*(?:([^:]{1,40}?)\s*:\s*)?(-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*$/i;

interface Series {
  name: string;
  values: number[];
  color: string;
}

/** Numeric serial lines ("12", "temp:21", "x:1,y:2") become chart series, newest points last. */
function parseSeries(lines: readonly string[]): Series[] {
  const byName = new Map<string, number[]>();
  for (const line of lines) {
    if (!line.trim()) continue;
    const parts = line.split(",");
    const values: [string, number][] = [];
    for (let k = 0; k < parts.length; k++) {
      const m = NUMERIC.exec(parts[k]);
      if (!m) {
        values.length = 0;
        break;
      }
      values.push([m[1]?.trim() || (k === 0 ? "data" : `data ${k + 1}`), Number(m[2])]);
    }
    for (const [name, value] of values) {
      if (!Number.isFinite(value)) continue;
      let list = byName.get(name);
      if (!list) {
        if (byName.size >= MAX_SERIES) continue;
        list = [];
        byName.set(name, list);
      }
      list.push(value);
      if (list.length > MAX_POINTS) list.shift();
    }
  }
  return [...byName.entries()].map(([name, values], i) => ({ name, values, color: SERIES_COLORS[i % SERIES_COLORS.length] }));
}

function formatNumber(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return Math.abs(n) >= 100 ? n.toFixed(0) : n.toFixed(2).replace(/\.?0+$/, "");
}

const CHART_W = 300;
const CHART_H = 70;

function SerialChart({ series }: { series: Series[] }) {
  let min = Infinity;
  let max = -Infinity;
  for (const s of series) {
    for (const v of s.values) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const pad = (max - min) * 0.08;
  const lo = min - pad;
  const hi = max + pad;
  const step = CHART_W / (MAX_POINTS - 1);
  const yOf = (v: number) => CHART_H - ((v - lo) / (hi - lo)) * CHART_H;

  return (
    <div className="sim-chart">
      <div className="sim-chart-plot">
        <svg
          className="sim-chart-svg"
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Chart of ${series.map((s) => s.name).join(", ")}`}
        >
          {[0.25, 0.5, 0.75].map((t) => (
            <line key={t} x1={0} x2={CHART_W} y1={CHART_H * t} y2={CHART_H * t} stroke="#3a3a3a" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          ))}
          {series.map((s) => {
            const offset = MAX_POINTS - s.values.length;
            const points = s.values.map((v, k) => `${((offset + k) * step).toFixed(2)},${yOf(v).toFixed(2)}`).join(" ");
            return (
              <polyline
                key={s.name}
                points={points}
                fill="none"
                stroke={s.color}
                strokeWidth={1.8}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        <span className="sim-chart-axis sim-chart-axis--max">{formatNumber(max)}</span>
        <span className="sim-chart-axis sim-chart-axis--min">{formatNumber(min)}</span>
      </div>
      <ul className="sim-chart-legend">
        {series.map((s) => (
          <li key={s.name}>
            <span className="sim-chart-swatch" style={{ background: s.color }} />
            <span className="sim-chart-name">{s.name}</span>
            <span className="sim-chart-value">{formatNumber(s.values[s.values.length - 1] ?? 0)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Dark serial monitor: a live chart of numeric lines above the raw, auto-scrolling output. */
export function SerialConsole({ sources, onClose }: SerialConsoleProps) {
  const [selected, setSelected] = useState(0);
  const index = Math.min(selected, Math.max(0, sources.length - 1));
  const lines = sources[index]?.lines ?? [];
  const series = useMemo(() => parseSeries(lines), [lines]);

  const logRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const last = lines.length > 0 ? lines[lines.length - 1] : "";

  useLayoutEffect(() => {
    const el = logRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [lines.length, last, index]);

  return (
    <section className="sim-serial" aria-label="Serial data">
      <header className="sim-serial-head">
        <span className="sim-serial-title">Serial</span>
        {sources.length > 1 ? (
          <span className="sim-serial-sources">
            {sources.map((s, i) => (
              <button
                key={s.label}
                type="button"
                className={`sim-serial-source${i === index ? " is-selected" : ""}`}
                aria-pressed={i === index}
                onClick={() => {
                  stickRef.current = true;
                  setSelected(i);
                }}
              >
                {s.label}
              </button>
            ))}
          </span>
        ) : null}
        <span className="sim-serial-count">{lines.length === 1 ? "1 line" : `${lines.length} lines`}</span>
        <button type="button" className="sim-serial-close" aria-label="Hide data" title="Hide data" onClick={onClose}>
          <CloseGlyph size={14} />
        </button>
      </header>
      {series.length > 0 ? <SerialChart series={series} /> : null}
      <div
        ref={logRef}
        className="sim-serial-log"
        tabIndex={0}
        aria-label="Serial output"
        onScroll={(e) => {
          const el = e.currentTarget;
          stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
      >
        {lines.length === 0 ? (
          <div className="sim-serial-empty">Nothing received yet. Data your program writes with the serial blocks shows up here.</div>
        ) : (
          lines.map((line, i) => (
            <div key={i} className="sim-serial-line">
              {line}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
