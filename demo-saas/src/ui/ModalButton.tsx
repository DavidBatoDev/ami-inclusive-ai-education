import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";
import { cx } from "./cx";
import { Icon, type IconName } from "./icons";

/** "primary" is the micro:bit purple used for main dialog actions; "red" is for destructive actions. */
export type ModalButtonVariant = "green" | "purple" | "blue" | "grey" | "primary" | "red";

export interface ModalButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "children" | "type"> {
  variant: ModalButtonVariant;
  /** Shown in a darker square segment (MakeCode "labeled icon button"). */
  icon?: IconName;
  /** Side of the icon segment; default "left". */
  iconSide?: "left" | "right";
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  children: ReactNode;
  type?: "button" | "submit" | "reset";
  ref?: Ref<HTMLButtonElement>;
}

/** MakeCode dialog button: 42px tall, bold 16px label, optional icon segment (e.g. green "Create ✓"). */
export function ModalButton({
  variant,
  icon,
  iconSide = "left",
  onClick,
  disabled,
  children,
  className,
  type = "button",
  ref,
  ...rest
}: ModalButtonProps) {
  const label = <span className="mc-btn__label">{children}</span>;
  const segment = icon ? (
    <span className="mc-btn__icon" aria-hidden="true">
      <Icon name={icon} size={16} />
    </span>
  ) : null;
  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={cx(
        "mc-btn",
        `mc-btn--${variant === "primary" ? "purple" : variant}`,
        icon && "mc-btn--labeled",
        icon && iconSide === "right" && "mc-btn--icon-right",
        className,
      )}
      disabled={disabled}
      onClick={onClick}
    >
      {iconSide === "right" ? (
        <>
          {label}
          {segment}
        </>
      ) : (
        <>
          {segment}
          {label}
        </>
      )}
    </button>
  );
}
