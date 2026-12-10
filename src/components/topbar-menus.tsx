"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { rpcForUser } from "@/lib/cloud/client";
import { useAccount } from "./account-provider";
import { AvatarFigure } from "./avatar";
import { Icon, type IconName } from "./icons";
import { useInstall } from "./pwa";

/**
 * Menyene øverst til høyre (10. des. 2026): profilbildet og bjella ruller ned en meny under knappen
 * (samme utfolding som «Personer», [data-expand]). Lukkes ved trykk utenfor, Escape eller ny side.
 */
function useDropdown() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); box.current?.querySelector<HTMLElement>("[aria-expanded]")?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", key); };
  }, [open]);
  return { open, setOpen, box };
}

export const SETTINGS_PAGES: { href: string; name: string; icon: IconName; text: string }[] = [
  { href: "/settings", name: "Profil", icon: "user", text: "Navn, e-post og avatar" },
  { href: "/settings/utseende", name: "Utseende", icon: "moon", text: "Lys, mørk og knappene" },
  { href: "/settings/kontakt", name: "Kontakt", icon: "message", text: "Send e-post og vanlige spørsmål" },
  { href: "/settings/innstillinger", name: "Innstillinger", icon: "settings", text: "Varsler, kjøp og data" },
];

/** Åpnet fra hjemskjermen: da er Luke allerede «installert». Menyen vises bare etter et trykk, så dette leses i nettleseren. */
const standalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function AccountMenu() {
  const { user, avatar } = useAccount();
  const path = usePathname();
  const { open, setOpen, box } = useDropdown();
  const here = SETTINGS_PAGES.some((page) => page.href === path);
  const { install, installed } = useInstall();
  if (!user) return <Link href="/settings" className="button secondary topbar-login">Logg inn</Link>;
  return (
    <div className="topbar-menu" ref={box}>
      <button type="button" className={`avatar${here || open ? " is-active" : ""}`} aria-label="Profil og innstillinger" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <AvatarFigure value={avatar} seed={user.id} />
      </button>
      {open && (
        <div className="topbar-menu-panel account-menu" role="menu" data-expand>
          <div data-stagger>
            {SETTINGS_PAGES.map((page) => (
              <Link key={page.href} href={page.href} role="menuitem" className={path === page.href ? "is-current" : undefined} aria-current={path === page.href ? "page" : undefined} onClick={() => setOpen(false)}>
                <span className="soft-icon"><Icon name={page.icon} size={17} /></span>
                <span><strong>{page.name}</strong><small>{page.text}</small></span>
              </Link>
            ))}
            {!installed && !standalone() && <button type="button" role="menuitem" className="account-menu-install" onClick={() => { setOpen(false); install(); }}>
              <span className="soft-icon"><Icon name="phone" size={17} /></span>
              <span><strong>Ta Luke med deg</strong><small>Legg til på hjemskjermen</small></span>
            </button>}
          </div>
        </div>
      )}
    </div>
  );
}

type Notice = { id: string; heading: string; body: string; url: string; createdAt: string; read: boolean };
const NOTICES_CHANGED = "luke:notices-changed";

/** Varslene på kontoen (siste 50). Oppdateres når appen vises igjen og hvert minutt. */
export function useNotices() {
  const { user } = useAccount();
  const [items, setItems] = useState<Notice[] | null>(null);
  const userId = user?.id ?? null;
  const load = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await rpcForUser(userId, "get_luke_notifications", {});
    // Finnes ikke funksjonen ennå (eller nettet er borte): tom liste, ingen feilmelding.
    setItems(error || !Array.isArray(data) ? (previous) => previous ?? [] : (data as Notice[]));
  }, [userId]);
  useEffect(() => {
    if (!userId) { setItems(null); return; }
    void load().catch(() => {});
    const visible = () => { if (document.visibilityState === "visible") void load().catch(() => {}); };
    const timer = window.setInterval(visible, 60000);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener(NOTICES_CHANGED, visible);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", visible); window.removeEventListener(NOTICES_CHANGED, visible); };
  }, [userId, load]);
  const markRead = useCallback(async (ids: string[] | null) => {
    if (!userId) return;
    setItems((list) => list?.map((item) => (ids === null || ids.includes(item.id) ? { ...item, read: true } : item)) ?? list);
    await rpcForUser(userId, "read_luke_notifications", { p_ids: ids });
  }, [userId]);
  return { items, load, markRead };
}

/** «i dag 14:05», «i går 09:12» eller «8. des. 20:15». */
export function noticeTime(value: string, now = new Date()) {
  const at = new Date(value);
  const clock = at.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit" });
  const day = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((day(now) - day(at)) / 86400000);
  if (days === 0) return `i dag ${clock}`;
  if (days === 1) return `i går ${clock}`;
  const date = at.toLocaleDateString("nb-NO", { day: "numeric", month: "short", ...(at.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
  return `${date} ${clock}`;
}

export function NotificationsMenu() {
  const { user } = useAccount();
  const router = useRouter();
  const { open, setOpen, box } = useDropdown();
  const { items, load, markRead } = useNotices();
  useEffect(() => { if (open) void load().catch(() => {}); }, [open, load]);
  if (!user) return null;
  const unread = items?.filter((item) => !item.read).length ?? 0;
  return (
    <div className="topbar-menu" ref={box}>
      <button type="button" className={`icon-button help-button notice-button${open ? " is-active" : ""}`} aria-label={unread ? `Varsler, ${unread} nye` : "Varsler"} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="bell" size={19} />
        {unread > 0 && <span className="notice-count" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="topbar-menu-panel notice-menu" role="dialog" aria-label="Varsler" data-expand>
          <div className="notice-menu-head">
            <strong>Varsler</strong>
            {unread > 0 && <button type="button" className="text-link" onClick={() => void markRead(null).catch(() => {})}>Merk alle som lest</button>}
          </div>
          {items === null ? <p className="notice-empty" role="status">Henter varsler …</p>
            : !items.length ? <p className="notice-empty">Ingen varsler ennå. Her kommer hilsener, innsendte utfordringer og påminnelser.</p>
            : <ul className="notice-list" data-stagger>
              {items.map((item) => (
                <li key={item.id}>
                  <button type="button" className={`notice-item${item.read ? "" : " is-unread"}`} onClick={() => {
                    setOpen(false);
                    if (!item.read) void markRead([item.id]).catch(() => {});
                    router.push(item.url);
                  }}>
                    <span className="notice-app" aria-hidden="true"><Icon name="bell" size={15} /></span>
                    <span className="notice-text">
                      <span className="notice-top"><strong>{item.heading}</strong><time dateTime={item.createdAt}>{noticeTime(item.createdAt)}</time></span>
                      <span className="notice-body">{item.body}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>}
        </div>
      )}
    </div>
  );
}
