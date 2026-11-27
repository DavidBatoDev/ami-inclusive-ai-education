import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { ICON_PROPS, type IconComponent } from "../../brand/icons";
import { T } from "../../brand/lexicon";
import { cn } from "./cn";
import { Wordmark } from "./Wordmark";

export interface NavItem {
  id: string;
  /** Visible label from T.nav. */
  label: string;
  /** Small line icon (v1). */
  icon?: IconComponent;
  /** Group heading this row sits under ("Build", "Launch"...). Rows with the same group are adjacent. */
  group?: string;
  /** Trailing count or chip. */
  badge?: ReactNode;
}

export interface NavLinkProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: ReactNode;
  icon?: IconComponent;
  badge?: ReactNode;
  /** Current screen: raised row, text color, aria-current="page". */
  active?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** One sidebar row, 34px: icon, label, optional badge. The active row is a raised white tile. */
export function NavLink({ label, icon: Icon, badge, active = false, type = "button", className, ref, ...rest }: NavLinkProps) {
  return (
    <button
      ref={ref}
      type={type}
      aria-current={active ? "page" : undefined}
      {...rest}
      className={cn(
        "group relative flex h-8.5 w-full items-center gap-2.5 rounded-tile px-2.5 text-left text-label transition-[background-color,color,box-shadow] duration-150",
        active
          ? "bg-surface font-medium text-text shadow-card ring-1 ring-border"
          : "text-text-2 hover:bg-surface/70 hover:text-text",
        className,
      )}
    >
      {Icon && (
        <Icon
          {...ICON_PROPS}
          size={17}
          className={cn("transition-colors", active ? "text-accent-text" : "text-text-3 group-hover:text-text-2")}
        />
      )}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge}
    </button>
  );
}

export interface AppShellProps {
  /** Sidebar rows, top to bottom. */
  nav: NavItem[];
  /** id of the current screen. */
  active: string;
  onNavigate: (id: string) => void;
  /** Under the wordmark: the workspace switcher. */
  header?: ReactNode;
  /** Bottom of the sidebar: the signed-in person. */
  footer?: ReactNode;
  /** The screen. Scrolls inside <main>. */
  children: ReactNode;
  className?: string;
  /** Fill the parent instead of the viewport (previews, screenshots). Default false = h-dvh. */
  contained?: boolean;
  /** Replaces the content wrapper's padding/width classes. */
  mainClassName?: string;
  /** Changing key replays the page entrance (pass the route). */
  contentKey?: string;
}

/**
 * App frame (v1): a quiet 232px sidebar on the canvas tone (wordmark, workspace switcher, grouped
 * nav with icons, the person) and a white main pane. The content column is centered, max 1080px.
 */
export function AppShell({
  nav,
  active,
  onNavigate,
  header,
  footer,
  children,
  className,
  mainClassName,
  contained,
  contentKey,
}: AppShellProps) {
  // Group adjacent rows under their heading.
  const groups: { name?: string; items: NavItem[] }[] = [];
  for (const item of nav) {
    const last = groups[groups.length - 1];
    if (last && last.name === item.group) last.items.push(item);
    else groups.push({ name: item.group, items: [item] });
  }
  return (
    <div className={cn("flex min-h-0 w-full overflow-hidden bg-surface-2 text-text", contained ? "h-full" : "h-dvh", className)}>
      <aside className="z-sticky flex w-58 shrink-0 flex-col">
        <div className="flex h-14 items-center px-4">
          <Wordmark size="md" />
        </div>
        {header && <div className="px-3 pb-3">{header}</div>}
        <nav aria-label={T.nav.label} className="ami-scroll flex-1 overflow-y-auto px-3 pb-3">
          {groups.map((g, gi) => (
            <div key={gi} className={cn(gi > 0 && "mt-4")}>
              {g.name && <p className="px-2.5 pb-1.5 text-caption font-medium text-text-3">{g.name}</p>}
              <ul className="flex flex-col gap-0.5">
                {g.items.map((item) => (
                  <li key={item.id}>
                    <NavLink
                      label={item.label}
                      icon={item.icon}
                      badge={item.badge}
                      active={item.id === active}
                      onClick={() => onNavigate(item.id)}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {footer && <div className="border-t border-border p-3">{footer}</div>}
      </aside>
      <main className="min-w-0 flex-1 overflow-hidden py-2 pr-2">
        <div className="ami-scroll h-full overflow-y-auto rounded-panel border border-border bg-surface shadow-card">
          <div key={contentKey} className={cn("ami-page-in mx-auto w-full max-w-270 px-8 pt-7 pb-16", mainClassName)}>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
