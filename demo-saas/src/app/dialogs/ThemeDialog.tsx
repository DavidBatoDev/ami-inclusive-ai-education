import type { Settings } from "../../contracts";
import { updateSettings, useSettings } from "../../store/settings";
import { Icon, Modal, cx } from "../../ui";
import type { DialogProps } from "./SignInDialog";

interface ThemeOption {
  id: Settings["theme"];
  name: string;
  description: string;
}

const THEMES: readonly ThemeOption[] = [
  { id: "light", name: "Light", description: "Blue header, white panels and a light grey workspace." },
  { id: "high-contrast", name: "High Contrast", description: "Black backgrounds, white text and yellow focus outlines." },
];

/** Small editor illustration in the colours of the theme. */
function ThemePreview({ hc }: { hc: boolean }) {
  const c = hc
    ? { header: "#000", line: "#fff", panel: "#000", sim: "#000", work: "#000", board: "#fff", block: "#000", accent: "#ff0" }
    : {
        header: "#3454d1",
        line: "#e9eef2",
        panel: "#fff",
        sim: "#fdfdff",
        work: "#ecf0f1",
        board: "#111",
        block: "#1e90ff",
        accent: "#00aa00",
      };
  const blockStroke = hc ? "#fff" : "none";
  return (
    <svg className="mc-theme-card__preview" viewBox="0 0 200 120" aria-hidden="true" focusable="false">
      <rect width="200" height="120" fill={c.work} />
      <rect width="200" height="16" fill={c.header} stroke={hc ? "#fff" : "none"} strokeWidth="1" />
      <rect x="6" y="5" width="6" height="6" rx="1.5" fill="#fff" />
      <rect x="15" y="6.5" width="20" height="3" rx="1.5" fill="#fff" />
      <rect x="0" y="16" width="56" height="94" fill={c.sim} stroke={hc ? "#fff" : c.line} strokeWidth="1" />
      <rect x="8" y="24" width="40" height="32" rx="4" fill={c.board} stroke={hc ? "#fff" : "none"} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={15 + i * 6} y="33" width="2" height="4" rx="0.5" fill={i === 2 ? (hc ? "#ff0" : "#ff5f5f") : hc ? "#000" : "#333"} />
      ))}
      <rect x="56" y="16" width="40" height="94" fill={c.panel} stroke={hc ? "#fff" : c.line} strokeWidth="1" />
      {["#1e90ff", "#d400d4", "#e63022", "#5c2d91", "#00aa00", "#00a4a6"].map((color, i) => (
        <g key={color}>
          <rect x="57" y={22 + i * 10} width="2.5" height="8" fill={hc ? "#fff" : color} />
          <rect x="63" y={25 + i * 10} width="22" height="2.5" rx="1.2" fill={hc ? "#fff" : color} />
        </g>
      ))}
      <rect x="106" y="26" width="38" height="20" rx="2" fill={c.block} stroke={blockStroke} />
      <rect x="152" y="26" width="38" height="28" rx="2" fill={c.block} stroke={blockStroke} />
      <rect x="158" y="36" width="28" height="9" rx="2" fill={hc ? "#000" : "#5c2d91"} stroke={blockStroke} />
      <rect x="0" y="110" width="200" height="10" fill={c.panel} stroke={hc ? "#fff" : c.line} strokeWidth="1" />
      <rect x="4" y="112" width="36" height="6" rx="1" fill={hc ? "#000" : "#6633cc"} stroke={hc ? c.accent : "none"} />
    </svg>
  );
}

/** Settings > Theme: Light or High Contrast. Applies immediately (App toggles the body class). */
export function ThemeDialog({ open, onClose }: DialogProps) {
  const { theme } = useSettings();
  const choose = (id: Settings["theme"]) => {
    updateSettings({ theme: id });
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Select Theme" className="mc-theme-dialog">
      <div className="mc-theme-grid">
        {THEMES.map((option) => {
          const selected = option.id === theme;
          return (
            <button
              key={option.id}
              type="button"
              className={cx("mc-theme-card", selected && "mc-theme-card--selected")}
              aria-pressed={selected}
              aria-label={option.name}
              onClick={() => choose(option.id)}
            >
              <ThemePreview hc={option.id === "high-contrast"} />
              <span className="mc-theme-card__name">
                {option.name}
                {selected && <Icon name="check" size={14} />}
              </span>
              <span className="mc-theme-card__description">{option.description}</span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
