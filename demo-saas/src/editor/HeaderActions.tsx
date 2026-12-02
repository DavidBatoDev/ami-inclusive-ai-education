import { useState } from "react";
import { HeaderIconButton, SignInButton } from "../app/MainMenu";
import { getSettings, updateSettings, useSettings } from "../store/settings";
import { Menu, MenuItem } from "../ui";
import { HELP_MENU, type HelpTopic } from "./dialogs/HelpDialog";

export type SettingsAction =
  | "projectSettings"
  | "extensions"
  | "connectDevice"
  | "print"
  | "deleteProject"
  | "versionHistory"
  | "language"
  | "theme"
  | "reportAbuse"
  | "reset"
  | "about";

export interface HeaderActionsProps {
  onHome(): void;
  onShare(): void;
  onHelp(topic: HelpTopic): void;
  onSettings(action: SettingsAction): void;
}

/** Right side of the editor header: Home, Share, Help ▾, Settings ▾ and Sign In. */
export function HeaderActions({ onHome, onShare, onHelp, onSettings }: HeaderActionsProps) {
  const { greenScreen, screenReader } = useSettings();
  const [open, setOpen] = useState<"help" | "settings" | null>(null);
  const [helpButton, setHelpButton] = useState<HTMLButtonElement | null>(null);
  const [settingsButton, setSettingsButton] = useState<HTMLButtonElement | null>(null);
  const close = () => setOpen(null);
  const toggle = (menu: "help" | "settings") => setOpen((current) => (current === menu ? null : menu));

  return (
    <>
      <HeaderIconButton icon="home" label="Home" onClick={onHome} />
      <HeaderIconButton icon="share" label="Share" onClick={onShare} />
      <HeaderIconButton
        ref={setHelpButton}
        icon="help"
        label="Help"
        aria-haspopup="menu"
        aria-expanded={open === "help"}
        active={open === "help"}
        onClick={() => toggle("help")}
      />
      <HeaderIconButton
        ref={setSettingsButton}
        icon="settings"
        label="Settings"
        tooltip="More..."
        aria-haspopup="menu"
        aria-expanded={open === "settings"}
        active={open === "settings"}
        onClick={() => toggle("settings")}
      />
      <SignInButton />

      <Menu open={open === "help"} onClose={close} anchor={helpButton} align="right" className="ed-header-menu" aria-label="Help">
        {HELP_MENU.map((item) => (
          <MenuItem key={item.topic} label={item.label} onClick={() => onHelp(item.topic)} />
        ))}
      </Menu>

      <Menu
        open={open === "settings"}
        onClose={close}
        anchor={settingsButton}
        align="right"
        className="ed-header-menu ed-settings-menu"
        aria-label="Settings"
      >
        <MenuItem icon="sliders" label="Project Settings" onClick={() => onSettings("projectSettings")} />
        <MenuItem icon="hdd" label="Extensions" onClick={() => onSettings("extensions")} />
        <MenuItem icon="link" label="Connect Device" onClick={() => onSettings("connectDevice")} />
        <MenuItem icon="print" label="Print..." onClick={() => onSettings("print")} />
        <MenuItem icon="trash" label="Delete Project" onClick={() => onSettings("deleteProject")} />
        <MenuItem icon="history" label="Version History" onClick={() => onSettings("versionHistory")} />
        <MenuItem divider icon="globe" label="Language" onClick={() => onSettings("language")} />
        <MenuItem icon="paint-brush" label="Theme" onClick={() => onSettings("theme")} />
        <MenuItem
          label="Green Screen"
          checkStyle="checkbox"
          checked={greenScreen}
          onClick={() => updateSettings({ greenScreen: !getSettings().greenScreen })}
        />
        <MenuItem
          label="Screen Reader Mode"
          checkStyle="checkbox"
          checked={screenReader}
          onClick={() => updateSettings({ screenReader: !getSettings().screenReader })}
        />
        <MenuItem divider icon="exclamation-circle" label="Report Abuse..." onClick={() => onSettings("reportAbuse")} />
        <MenuItem icon="sign-out" label="Reset" onClick={() => onSettings("reset")} />
        <MenuItem label="About..." onClick={() => onSettings("about")} />
      </Menu>
    </>
  );
}
