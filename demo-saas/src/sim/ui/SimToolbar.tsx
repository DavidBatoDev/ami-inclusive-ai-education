import type { ReactNode } from "react";
import {
  BugGlyph,
  CameraGlyph,
  CompressGlyph,
  ExpandGlyph,
  PlayGlyph,
  RefreshGlyph,
  StopGlyph,
  VolumeMuteGlyph,
  VolumeUpGlyph,
} from "./icons";

export interface SimToolbarProps {
  /** Stopped or restarting: the first button becomes a green play button. */
  stopped: boolean;
  slowMo: boolean;
  muted: boolean;
  /** Rendered inside the fullscreen view: the last button exits fullscreen. */
  fullscreen?: boolean;
  onStopPlay(): void;
  onRestart(): void;
  onSlowMo(): void;
  onMute(): void;
  onScreenshot(): void;
  onFullscreen(): void;
}

interface ToolButtonProps {
  label: string;
  onClick(): void;
  active?: boolean;
  /** Toggle buttons expose their state with aria-pressed. */
  pressed?: boolean;
  className?: string;
  children: ReactNode;
}

function ToolButton({ label, onClick, active = false, pressed, className, children }: ToolButtonProps) {
  return (
    <button
      type="button"
      className={`sim-tb-btn${active ? " is-active" : ""}${className ? ` ${className}` : ""}`}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** The simulator toolbar: [stop/play | restart | slow-mo] [mute] [screenshot | fullscreen]. */
export function SimToolbar({ stopped, slowMo, muted, fullscreen = false, onStopPlay, onRestart, onSlowMo, onMute, onScreenshot, onFullscreen }: SimToolbarProps) {
  return (
    <div className="sim-toolbar" role="group" aria-label="Simulator controls">
      <div className="sim-tb-group sim-tb-group--run">
        <ToolButton
          label={stopped ? "Start the simulator" : "Stop the simulator"}
          className={stopped ? "sim-tb-play" : "sim-tb-stop"}
          onClick={onStopPlay}
        >
          {stopped ? <PlayGlyph /> : <StopGlyph />}
        </ToolButton>
        <ToolButton label="Restart the simulator" onClick={onRestart}>
          <RefreshGlyph />
        </ToolButton>
        <ToolButton label="Slow-Mo" active={slowMo} pressed={slowMo} onClick={onSlowMo}>
          <BugGlyph />
        </ToolButton>
      </div>
      <div className="sim-tb-group">
        <ToolButton label={muted ? "Unmute audio" : "Mute audio"} active={muted} onClick={onMute}>
          {muted ? <VolumeMuteGlyph /> : <VolumeUpGlyph />}
        </ToolButton>
      </div>
      <div className="sim-tb-group">
        <ToolButton label="Take Screenshot" onClick={onScreenshot}>
          <CameraGlyph />
        </ToolButton>
        <ToolButton label={fullscreen ? "Exit fullscreen" : "Launch in fullscreen"} onClick={onFullscreen}>
          {fullscreen ? <CompressGlyph /> : <ExpandGlyph />}
        </ToolButton>
      </div>
    </div>
  );
}
