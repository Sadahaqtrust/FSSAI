import { useEffect, useState } from 'react';
import { Menu, Moon, PenLine, Sun, X } from 'lucide-react';

interface TopBarProps {
  onOpenPublishModal: () => void;
}

const NAV_LINKS = [
  { href: '#gazette', label: 'Notices' },
  { href: '#testing-labs', label: 'Testing Labs' },
  { href: '#citizen-agent', label: 'Ask Haryana AI' },
  { href: '#labelling-ecommerce', label: 'Labels & Acts' },
  { href: '#syndication', label: 'Feeds' },
];

function useTheme() {
  const [dark, setDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      // storage can be unavailable in private mode; the toggle still works for this session
    }
  };

  return { dark, toggle };
}

export function TopBar({ onOpenPublishModal }: TopBarProps) {
  const { dark, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const linkClass =
    'whitespace-nowrap shrink-0 rounded-full px-3 py-2 transition-colors duration-150 hover:bg-soft2 hover:text-ink';

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-4 py-3 sm:px-8 md:gap-6">
          <a
            href="#top"
            className="shrink-0 rounded-full font-serif text-base font-bold tracking-tight whitespace-nowrap text-ink sm:text-lg"
          >
            <span aria-hidden="true">🥗 </span>foodsafety.sadahaq.org
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 text-sm font-medium text-muted md:flex"
          >
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className={linkClass}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggle}
              aria-pressed={dark}
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-field text-ink hover:bg-soft2"
            >
              {dark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenPublishModal}
              className="hidden min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold whitespace-nowrap text-on-brand shadow-soft hover:bg-brand-deep sm:inline-flex"
            >
              <PenLine className="h-4 w-4" aria-hidden="true" />
              <span>Share a notice</span>
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-field text-ink hover:bg-soft2 md:hidden"
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Mobile navigation"
            className="animate-pop-in border-t border-line bg-surface px-4 pt-3 pb-4 md:hidden"
          >
            <ul className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex min-h-11 items-center justify-center rounded-2xl bg-soft px-3 text-sm font-semibold text-ink hover:bg-soft2"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenPublishModal();
              }}
              className="mt-3 flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-on-brand hover:bg-brand-deep"
            >
              <PenLine className="h-4 w-4" aria-hidden="true" />
              <span>Share a notice</span>
            </button>
          </nav>
        )}
      </header>

      {/* Floating bottom action on phones so the main action is always one tap away */}
      <button
        type="button"
        onClick={onOpenPublishModal}
        className="fixed right-4 bottom-4 z-30 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-on-brand shadow-lift hover:bg-brand-deep sm:hidden"
      >
        <PenLine className="h-4 w-4" aria-hidden="true" />
        <span>Share a notice</span>
      </button>
    </>
  );
}
