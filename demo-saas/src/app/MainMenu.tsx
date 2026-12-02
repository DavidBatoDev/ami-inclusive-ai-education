import { useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import { Logo } from "../brand/Logo";
import { Icon, Tooltip, cx, type IconName } from "../ui";
import { SignInDialog } from "./dialogs/SignInDialog";

export interface MainMenuProps {
  /** Centre slot (the editor's Blocks / JavaScript toggle). */
  center?: ReactNode;
  /** Right-hand icons and the Sign In button. */
  right: ReactNode;
  className?: string;
}

/** The 64px blue header used by every page: logo on the left, optional centre content, actions on the right. */
export function MainMenu({ center, right, className }: MainMenuProps) {
  return (
    <header id="mainmenu" role="banner" className={cx("mc-mainmenu", className)}>
      <nav aria-label="Main menu" className="mc-mainmenu__nav">
        <div className="mc-mainmenu__left">
          <Logo />
        </div>
        <div className="mc-mainmenu__center">{center}</div>
        <div className="mc-mainmenu__right">{right}</div>
      </nav>
    </header>
  );
}

export interface HeaderIconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label" | "type"> {
  icon: IconName;
  /** Accessible name and tooltip, e.g. "Home", "Share", "Help", "Settings". */
  label: string;
  /** Tooltip text when it should differ from the label (e.g. "More..."). */
  tooltip?: string;
  /** Pressed / menu-open look. */
  active?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** 64x64 white icon button for the header, with a tooltip. */
export function HeaderIconButton({ icon, label, tooltip, active, className, ref, ...rest }: HeaderIconButtonProps) {
  return (
    <Tooltip content={tooltip ?? label} disabled={active}>
      <button
        {...rest}
        ref={ref}
        type="button"
        aria-label={label}
        className={cx("mc-header-btn", active && "mc-header-btn--active", className)}
      >
        <Icon name={icon} size={26} />
      </button>
    </Tooltip>
  );
}

export interface SignInButtonProps {
  /** Custom handler; by default the button opens the Sign in dialog. */
  onClick?: () => void;
}

/** The light "Sign In" pill on the right of the header. */
export function SignInButton({ onClick }: SignInButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="mc-signin"
        aria-label="Sign In"
        onClick={() => (onClick ? onClick() : setOpen(true))}
      >
        <span className="mc-signin__label">Sign In</span>
        <Icon name="user-plus-circle" size={24} />
      </button>
      {!onClick && <SignInDialog open={open} onClose={() => setOpen(false)} />}
    </>
  );
}
