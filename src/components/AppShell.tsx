'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen, Briefcase, ChartNoAxesColumn, ChevronRight, Code2, Compass, FlaskConical,
  FolderGit2, GraduationCap, Languages, LayoutDashboard, Library, Menu, Monitor, Moon,
  Search, Settings, StickyNote, Sun, Terminal, X,
} from 'lucide-react';
import { ensureInitializedStorage } from '@/lib/storage/db';
import { searchCurriculum } from '@/lib/content/curriculum';

export type ThemeChoice = 'light dark' | 'light' | 'dark';

const NAV_GROUPS = [
  {
    label: 'Học tập',
    items: [
      { href: '/dashboard', label: 'Bảng điều khiển', icon: LayoutDashboard },
      { href: '/roadmap', label: 'Lộ trình học', icon: ChartNoAxesColumn },
      { href: '/learn', label: 'Kho bài học', icon: BookOpen },
      { href: '/practice', label: 'Luyện tập', icon: Code2 },
      { href: '/onboarding', label: 'Chẩn đoán đầu vào', icon: Compass },
    ],
  },
  {
    label: 'Thực hành AI',
    items: [
      { href: '/playground', label: 'Python Playground', icon: Terminal },
      { href: '/labs', label: 'Phòng thí nghiệm AI', icon: FlaskConical },
      { href: '/projects', label: 'Dự án & Portfolio', icon: FolderGit2 },
      { href: '/assessments', label: 'Kiểm tra Mastery', icon: GraduationCap },
    ],
  },
  {
    label: 'Tài nguyên',
    items: [
      { href: '/notes', label: 'Ghi chú & Ôn tập', icon: StickyNote },
      { href: '/english', label: 'Tiếng Anh & Thuật ngữ', icon: Languages },
      { href: '/resources', label: 'Nguồn & Thư viện', icon: Library },
      { href: '/career', label: 'Mục tiêu Nghề nghiệp', icon: Briefcase },
      { href: '/settings', label: 'Cài đặt & Sao lưu', icon: Settings },
    ],
  },
];

const THEMES = [
  { value: 'light', label: 'Sáng', ariaLabel: 'Giao diện Sáng', icon: Sun },
  { value: 'light dark', label: 'Hệ thống', ariaLabel: 'Giao diện Theo hệ thống', icon: Monitor },
  { value: 'dark', label: 'Tối', ariaLabel: 'Giao diện Tối', icon: Moon },
] as const;

export function applyThemeChoice(choice: ThemeChoice): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  meta?.setAttribute('content', choice);
  if (choice === 'light' || choice === 'dark') {
    document.documentElement.setAttribute('data-theme', choice);
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  try {
    if (choice === 'light' || choice === 'dark') localStorage.setItem('color-scheme', choice);
    else localStorage.removeItem('color-scheme');
  } catch {
    // Theme still applies to the current document when storage is unavailable.
  }
}

function NavMenu({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Điều hướng chính" className="workspace-nav">
      {NAV_GROUPS.map((group) => (
        <div className="workspace-nav-group" key={group.label}>
          <p>{group.label}</p>
          <ul aria-label={group.label}>
            {group.items.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  prefetch={false}
                  onClick={onNavigate}
                  aria-current={pathname === href || pathname.startsWith(href + '/') ? 'page' : undefined}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchToggleRef = useRef<HTMLButtonElement>(null);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('light dark');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    void ensureInitializedStorage().catch(() => undefined);
    const root = document.documentElement;
    const readTheme = () => {
      const theme = root.getAttribute('data-theme');
      setThemeChoice(theme === 'light' || theme === 'dark' ? theme : 'light dark');
    };
    const observer = new MutationObserver(readTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    // Theme is set before hydration by the layout.
    void Promise.resolve().then(readTheme);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) searchRef.current?.focus();
  }, [mobileSearchOpen]);

  const searchResults = useMemo(
    () => (searchQuery.trim() ? searchCurriculum(searchQuery) : []),
    [searchQuery],
  );

  const closeSearch = (restoreFocus = false) => {
    setSearchQuery('');
    setSearchFocused(false);
    setMobileSearchOpen(false);
    if (restoreFocus) searchToggleRef.current?.focus();
  };

  return (
    <div className="workspace-shell">
      <a href="#main-content" className="skip-link">Bỏ qua thanh điều hướng</a>

      <header className="workspace-header">
        <div className="workspace-brand-group">
          <button
            type="button"
            onClick={() => drawerRef.current?.showModal()}
            className="workspace-icon-button workspace-mobile-trigger"
            aria-label="Mở trình đơn điều hướng"
            aria-haspopup="dialog"
          >
            <Menu size={21} aria-hidden="true" />
          </button>
          <Link href="/dashboard" className="workspace-brand">
            <span className="workspace-mark" aria-hidden="true"><Terminal size={20} strokeWidth={2.5} /></span>
            <span>AI Forge</span>
          </Link>
        </div>

        <div
          id="workspace-search"
          role="search"
          className="workspace-search"
          data-open={mobileSearchOpen || undefined}
          onFocus={() => setSearchFocused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSearchFocused(false);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape') {
              event.preventDefault();
              closeSearch(mobileSearchOpen);
            } else if (event.key === 'Enter' && event.target === searchRef.current && searchResults[0]) {
              event.preventDefault();
              router.push(searchResults[0].href);
              closeSearch();
            }
          }}
        >
          <label htmlFor="global-curriculum-search" className="sr-only">
            Tìm bài học, bài tập, thuật ngữ hoặc nguồn tài liệu
          </label>
          <Search className="workspace-search-icon" size={18} aria-hidden="true" />
          <input
            id="global-curriculum-search"
            ref={searchRef}
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Tìm bài học, bài tập, thuật ngữ…"
          />
          {searchFocused && searchQuery.trim() && (
            <div role="region" aria-label="Kết quả tìm kiếm" className="workspace-search-results">
              {searchResults.length ? (
                <ul>
                  {searchResults.slice(0, 10).map((item) => (
                    <li key={item.kind + '-' + item.id}>
                      <Link href={item.href} prefetch={false} onClick={() => closeSearch()}>
                        <span>
                          <strong>{item.titleVi}</strong>
                          {item.subtitleEn && <small>{item.subtitleEn}</small>}
                        </span>
                        <ChevronRight size={16} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p role="status">Chưa có kết quả. Thử một từ khóa ngắn hơn.</p>}
            </div>
          )}
        </div>

        <div className="workspace-header-tools">
          <button
            type="button"
            ref={searchToggleRef}
            className="workspace-icon-button workspace-search-toggle"
            aria-controls="workspace-search"
            aria-expanded={mobileSearchOpen}
            aria-label={mobileSearchOpen ? 'Đóng tìm kiếm' : 'Mở tìm kiếm'}
            onClick={() => mobileSearchOpen ? closeSearch() : setMobileSearchOpen(true)}
          >
            {mobileSearchOpen ? <X size={20} aria-hidden="true" /> : <Search size={19} aria-hidden="true" />}
          </button>
          <div role="group" aria-label="Chế độ giao diện" className="workspace-themes">
            {THEMES.map(({ value, label, ariaLabel, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => applyThemeChoice(value)}
                aria-pressed={themeChoice === value}
                aria-label={ariaLabel}
                title={ariaLabel}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="workspace-body">
        <aside className="workspace-rail">
          <NavMenu pathname={pathname} />
        </aside>
        <main id="main-content" tabIndex={-1} className="workspace-main">
          {children}
        </main>
      </div>

      <dialog
        ref={drawerRef}
        className="nav-drawer-dialog"
        aria-label="Trình đơn điều hướng"
        onClick={(event) => {
          if (event.target === drawerRef.current) drawerRef.current?.close();
        }}
      >
        <div className="workspace-drawer-heading">
          <span>AI Forge</span>
          <button
            type="button"
            onClick={() => drawerRef.current?.close()}
            className="workspace-icon-button"
            aria-label="Đóng trình đơn"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <NavMenu pathname={pathname} onNavigate={() => drawerRef.current?.close()} />
      </dialog>
    </div>
  );
}
