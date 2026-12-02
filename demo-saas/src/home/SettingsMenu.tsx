import { useState } from "react";
import { HeaderIconButton } from "../app/MainMenu";
import { updateSettings, useSettings } from "../store/settings";
import { Menu, MenuItem } from "../ui";

export type SettingsDialog = "language" | "theme" | "reset" | "about";

export interface SettingsMenuProps {
  onOpenDialog: (dialog: SettingsDialog) => void;
}

/** Home page gear menu: Language, Theme, Screen Reader Mode | Reset, About... */
export function SettingsMenu({ onOpenDialog }: SettingsMenuProps) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const { screenReader } = useSettings();
  const menuId = "home-settings-menu";

  return (
    <>
      <HeaderIconButton
        ref={setAnchor}
        icon="settings"
        label="Settings"
        tooltip="Settings"
        active={open}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
      />
      <Menu
        id={menuId}
        open={open}
        onClose={() => setOpen(false)}
        anchor={anchor}
        align="right"
        aria-label="Settings"
        className="home-settings-menu"
      >
        <MenuItem icon="globe" label="Language" onClick={() => onOpenDialog("language")} />
        <MenuItem icon="paint-brush" label="Theme" onClick={() => onOpenDialog("theme")} />
        <MenuItem
          label="Screen Reader Mode"
          checkStyle="checkbox"
          checked={screenReader}
          onClick={() => updateSettings({ screenReader: !screenReader })}
        />
        <MenuItem icon="sign-out" label="Reset" divider onClick={() => onOpenDialog("reset")} />
        <MenuItem label="About..." onClick={() => onOpenDialog("about")} />
      </Menu>
    </>
  );
}
