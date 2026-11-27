'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  FlaskConical,
  FolderGit2,
  GraduationCap,
  Languages,
  LayoutDashboard,
  Library,
  Menu,
  Monitor,
  Moon,
  Search,
  Settings,
  StickyNote,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { ensureInitializedStorage } from '@/lib/storage/db';
import { searchCurriculum } from '@/lib/content/curriculum';

export type ThemeChoice = 'light dark' | 'light' | 'dark';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Bảng điều khiển', icon: LayoutDashboard },
  { href: '/onboarding', label: 'Chẩn đoán đầu vào', icon: Compass },
  { href: '/roadmap', label: 'Lộ trình 420p/tuần', icon: GraduationCap },
  { href: '/learn', label: 'Bài học & Thực hành', icon: BookOpen },
  { href: '/practice', label: 'Luyện tập (L1–L5)', icon: Code2 },
  { href: '/playground', label: 'Python Playground', icon: Terminal },
  { href: '/labs', label: '15 Phòng thí nghiệm AI', icon: FlaskConical },
  { href: '/projects', label: 'Dự án & Portfolio', icon: FolderGit2 },
  { href: '/assessments', label: 'Kiểm tra Mastery', icon: GraduationCap },
  { href: '/resources', label: 'Nguồn & Thư viện', icon: Library },
  { href: '/english', label: 'Tiếng Anh & Thuật ngữ', icon: Languages },
  { href: '/career', label: 'Mục tiêu Nghề nghiệp', icon: Briefcase },
  { href: '/notes', label: 'Ghi chú & Ôn tập', icon: StickyNote },
  { href: '/settings', label: 'Cài đặt & Sao lưu', icon: Settings },
];

export function applyThemeChoice(choice: ThemeChoice): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', choice);
  }
  if (choice === 'light' || choice === 'dark') {
    document.documentElement.setAttribute('data-theme', choice);
    try {
      localStorage.setItem('color-scheme', choice);
    } catch {
      // Ignore private mode restrictions
    }
  } else {
    document.documentElement.removeAttribute('data-theme');
    try {
      localStorage.removeItem('color-scheme');
    } catch {
      // Ignore
    }
  }
}

function NavMenu({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Điều hướng chính" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors"
            style={{
              backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
              color: active ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('light dark');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem('color-scheme');
        if (saved === 'light' || saved === 'dark') {
          setThemeChoice(saved);
        }
      } catch {
        // Ignore
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const searchResults = useMemo(
    () => (searchQuery.trim() ? searchCurriculum(searchQuery) : []),
    [searchQuery],
  );

  const handleThemeChange = (next: ThemeChoice) => {
    setThemeChoice(next);
    applyThemeChoice(next);
  };

  const openDrawer = () => {
    drawerRef.current?.showModal();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#main-content" className="skip-link">
        Bỏ qua thanh điều hướng
      </a>

      {/* Header bar */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b px-4 py-2.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openDrawer}
            className="btn-secondary lg:hidden"
            aria-label="Mở trình đơn điều hướng"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 font-semibold text-base tracking-tight no-underline"
          >
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
            >
              AF
            </span>
            <span>AI Forge V2</span>
          </Link>
        </div>

        {/* Search input */}
        <div className="relative flex-1 max-w-md hidden sm:block">
          <label htmlFor="global-curriculum-search" className="sr-only">
            Tìm bài học, bài tập, thuật ngữ hoặc nguồn tài liệu
          </label>
          <div className="relative flex items-center">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              id="global-curriculum-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bài học, thuật ngữ, L1–L5, nguồn..."
              className="w-full rounded-md border py-1.5 pl-9 pr-3 text-sm"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          {searchResults.length > 0 && (
            <div
              role="region"
              aria-label="Kết quả tìm kiếm"
              className="absolute left-0 right-0 top-full mt-1 max-h-80 overflow-y-auto rounded-md border p-2 shadow-lg z-50"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
              }}
            >
              {searchResults.slice(0, 10).map((item) => (
                <Link
                  key={`${item.kind}-${item.id}`}
                  href={item.href}
                  onClick={() => setSearchQuery('')}
                  className="block rounded px-2.5 py-1.5 text-sm no-underline hover:opacity-90"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <div className="font-medium">{item.titleVi}</div>
                  {item.subtitleEn && (
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {item.subtitleEn}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Theme switcher (3-state) */}
        <div
          role="group"
          aria-label="Chế độ giao diện"
          className="flex items-center rounded-md border p-0.5"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-subtle)' }}
        >
          <button
            type="button"
            onClick={() => handleThemeChange('light')}
            aria-pressed={themeChoice === 'light'}
            aria-label="Giao diện Sáng"
            title="Giao diện Sáng"
            className="rounded px-2 py-1 text-xs font-medium flex items-center gap-1"
            style={{
              backgroundColor: themeChoice === 'light' ? 'var(--bg-surface)' : 'transparent',
              color: themeChoice === 'light' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <Sun size={14} aria-hidden="true" />
            <span className="hidden md:inline">Sáng</span>
          </button>
          <button
            type="button"
            onClick={() => handleThemeChange('light dark')}
            aria-pressed={themeChoice === 'light dark'}
            aria-label="Giao diện Theo hệ thống"
            title="Theo hệ thống"
            className="rounded px-2 py-1 text-xs font-medium flex items-center gap-1"
            style={{
              backgroundColor: themeChoice === 'light dark' ? 'var(--bg-surface)' : 'transparent',
              color: themeChoice === 'light dark' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <Monitor size={14} aria-hidden="true" />
            <span className="hidden md:inline">Hệ thống</span>
          </button>
          <button
            type="button"
            onClick={() => handleThemeChange('dark')}
            aria-pressed={themeChoice === 'dark'}
            aria-label="Giao diện Tối"
            title="Giao diện Tối"
            className="rounded px-2 py-1 text-xs font-medium flex items-center gap-1"
            style={{
              backgroundColor: themeChoice === 'dark' ? 'var(--bg-surface)' : 'transparent',
              color: themeChoice === 'dark' ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <Moon size={14} aria-hidden="true" />
            <span className="hidden md:inline">Tối</span>
          </button>
        </div>
      </header>

      {/* Main layout: Sidebar + Content */}
      <div className="flex flex-1">
        <aside
          className="hidden lg:block w-64 shrink-0 border-r p-3"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="sticky top-16">
            <NavMenu pathname={pathname} />
            <div
              className="mt-4 border-t pt-3 text-xs space-y-1"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
            >
              <div className="tabular-nums font-medium" style={{ color: 'var(--text-secondary)' }}>
                Trần học: 420 phút/tuần
              </div>
              <div>Local-first · IndexedDB · Không đăng nhập</div>
            </div>
          </div>
        </aside>

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 max-w-6xl">
          {children}
        </main>
      </div>

      {/* Native <dialog> mobile navigation drawer */}
      <dialog
        ref={drawerRef}
        className="nav-drawer-dialog"
        aria-label="Trình đơn điều hướng"
        onClick={(e) => {
          if (e.target === drawerRef.current) drawerRef.current?.close();
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <span className="font-semibold text-sm">Điều hướng AI Forge V2</span>
          <button
            type="button"
            onClick={() => drawerRef.current?.close()}
            className="btn-secondary"
            aria-label="Đóng trình đơn"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="p-3 overflow-y-auto">
          <NavMenu pathname={pathname} onNavigate={() => drawerRef.current?.close()} />
        </div>
      </dialog>
    </div>
  );
}
