'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen, Briefcase, ChartNoAxesColumn, ChevronRight, Code2, Compass, FlaskConical,
  FolderGit2, GraduationCap, Languages, LayoutDashboard, Library, Menu, Monitor, Moon,
  PanelLeftClose, PanelLeftOpen, Search, Settings, StickyNote, Sun, Terminal, X,
} from 'lucide-react';
import { ensureInitializedStorage } from '@/lib/storage/db';
import {
  CAREER_TARGETS,
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  TRACKS,
  searchCurriculum,
  type CurriculumSearchResult,
} from '@/lib/content/curriculum';
import { CAREER_TARGET_VI } from '@/lib/content/careerTranslations';
import { MATH_STAGE_REMEDIALS } from '@/lib/diagnostic/mathReadiness';
import { LAB_CATALOG } from '@/lib/labs/engines';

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
    // Theme still applies to current document when storage is blocked.
  }
}

function NavMenu({
  pathname,
  collapsed = false,
  onNavigate,
}: {
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Điều hướng chính" className="workspace-nav">
      {NAV_GROUPS.map((group) => (
        <div className="workspace-nav-group" key={group.label}>
          <p>{group.label}</p>
          <ul aria-label={group.label}>
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + '/');
              return (
                <li key={href}>
                  <Link
                    href={href}
                    prefetch={false}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    title={collapsed ? label : undefined}
                  >
                    <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                </li>
              );
            })}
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
  const [railCollapsed, setRailCollapsed] = useState(false);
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
    const readRail = () => {
      try {
        if (localStorage.getItem('aiforge-rail-collapsed') === '1') {
          setRailCollapsed(true);
        }
      } catch {}
    };
    const observer = new MutationObserver(readTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    void Promise.resolve().then(() => {
      readTheme();
      readRail();
    });

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const next: ThemeChoice = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark';
        applyThemeChoice(next);
      }
    };
    window.addEventListener('storage', onStorage);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = activeEl?.tagName;
      const inEditableWidget =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(activeEl?.isContentEditable) ||
        activeEl?.getAttribute('role') === 'textbox' ||
        Boolean(activeEl?.closest('.monaco-editor'));
      if (e.key === '/' && !inEditableWidget) {
        e.preventDefault();
        if (window.matchMedia?.('(max-width: 39.99rem)').matches) {
          setMobileSearchOpen(true);
        } else {
          searchRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    // Light-dismiss coordinate fallback for browsers lacking <dialog closedby="any">
    const dlg = drawerRef.current;
    let pressedOutside = false;
    const isOutside = (event: PointerEvent, dialog: HTMLDialogElement) => {
      const r = dialog.getBoundingClientRect();
      return (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      );
    };
    const onPointerDown = (e: PointerEvent) => {
      if (dlg) pressedOutside = isOutside(e, dlg);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (dlg && pressedOutside && isOutside(e, dlg)) dlg.close();
    };
    if (dlg && typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      dlg.addEventListener('pointerdown', onPointerDown);
      dlg.addEventListener('pointerup', onPointerUp);
    }

    return () => {
      observer.disconnect();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('keydown', onKeyDown);
      dlg?.removeEventListener('pointerdown', onPointerDown);
      dlg?.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) searchRef.current?.focus();
  }, [mobileSearchOpen]);

  const toggleRail = () => {
    setRailCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('aiforge-rail-collapsed', next ? '1' : '0');
      } catch {}
      return next;
    });
  };

  const searchResults = useMemo(() => {
    const raw = searchQuery.trim();
    if (!raw) return [];
    const base = searchCurriculum(raw);
    const seenKeys = new Set(base.map((item) => `${item.kind}:${item.id}`));
    const extras: CurriculumSearchResult[] = [];
    const labMatches: CurriculumSearchResult[] = [];
    const q = raw.toLowerCase();
    const norm = q === 'track_da' ? 'track-da' : q;

    // Match 15 Interactive AI Labs (ISS-04-008)
    for (const lab of LAB_CATALOG) {
      if (
        lab.id.toLowerCase().includes(norm) ||
        lab.titleVi.toLowerCase().includes(norm) ||
        lab.titleEn.toLowerCase().includes(q) ||
        lab.summaryVi.toLowerCase().includes(norm) ||
        lab.linkedLessonId.toLowerCase().includes(norm) ||
        norm === 'lab' ||
        norm === 'labs' ||
        norm.includes('phòng thí nghiệm')
      ) {
        const key = `lab:${lab.id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          labMatches.push({
            id: lab.id,
            kind: 'lesson',
            titleVi: lab.titleVi,
            subtitleEn: `Phòng thí nghiệm AI · ${lab.titleEn}`,
            href: `/labs/${lab.id}`,
          });
        }
      }
    }

    // Match TRACKS (e.g. TRACK_DA / track-da) -> surface lessons, project & mastery gate of that track
    for (const track of TRACKS) {
      if (
        track.id.toLowerCase().includes(norm) ||
        track.code.toLowerCase().includes(q) ||
        track.titleVi.toLowerCase().includes(norm)
      ) {
        for (const lesson of GRAPH_LESSONS) {
          if (track.phaseIds.includes(lesson.phaseId) && !seenKeys.has(`lesson:${lesson.id}`)) {
            seenKeys.add(`lesson:${lesson.id}`);
            extras.push({
              id: lesson.id,
              kind: 'lesson',
              titleVi: lesson.titleVi,
              subtitleEn: `${track.code} · ${lesson.id}`,
              href: `/learn/${lesson.id}`,
            });
          }
        }
        for (const proj of GRAPH_PROJECTS) {
          if (track.phaseIds.includes(proj.phaseId) && !seenKeys.has(`project:${proj.id}`)) {
            seenKeys.add(`project:${proj.id}`);
            extras.push({
              id: proj.id,
              kind: 'project',
              titleVi: proj.titleVi,
              subtitleEn: `${track.code} · ${proj.id}`,
              href: `/projects/${proj.id}`,
            });
          }
        }
        for (const assess of GRAPH_ASSESSMENTS) {
          if (track.phaseIds.includes(assess.phaseId) && !seenKeys.has(`assessment:${assess.id}`)) {
            seenKeys.add(`assessment:${assess.id}`);
            extras.push({
              id: assess.id,
              kind: 'assessment',
              titleVi: assess.titleVi,
              subtitleEn: `${track.code} · ${assess.id}`,
              href: `/assessments/${assess.id}`,
            });
          }
        }
      }
    }

    // Match Career Targets (including career-da-intern)
    for (const target of CAREER_TARGETS) {
      const vi = CAREER_TARGET_VI[target.id];
      if (
        target.id.toLowerCase().includes(norm) ||
        target.target_code.toLowerCase().includes(q) ||
        target.role_title.toLowerCase().includes(q) ||
        (vi?.roleTitleVi.toLowerCase().includes(norm) ?? false)
      ) {
        const key = `source:${target.id}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          extras.push({
            id: target.id,
            kind: 'source',
            titleVi: vi?.roleTitleVi ?? target.role_title,
            subtitleEn: `Mục tiêu nghề nghiệp · ${target.id}`,
            href: '/career',
          });
        }
      }
    }

    // Match Math Stage Remedial Drills (drill-math-*)
    for (const rem of Object.values(MATH_STAGE_REMEDIALS)) {
      if (
        rem.activity.refId.toLowerCase().includes(norm) ||
        rem.activity.titleVi.toLowerCase().includes(norm)
      ) {
        const key = `exercise:${rem.activity.refId}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          extras.push({
            id: rem.activity.refId,
            kind: 'exercise',
            titleVi: rem.activity.titleVi,
            subtitleEn: `Bài bù Toán 30 phút · ${rem.activity.refId}`,
            href: `/practice/${rem.activity.refId}`,
          });
        }
      }
    }

    return [...labMatches, ...base, ...extras].slice(0, 40);
  }, [searchQuery]);

  const closeSearch = (restoreFocus = false) => {
    setSearchQuery('');
    setSearchFocused(false);
    setMobileSearchOpen(false);
    if (restoreFocus) searchToggleRef.current?.focus();
  };

  return (
    <div className="workspace-shell" data-rail-collapsed={railCollapsed ? 'true' : 'false'}>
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
            <Menu size={19} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <Link href="/dashboard" className="workspace-brand">
            <span className="workspace-mark" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M3.5 2.25H10.2L12.5 4.55V13.75L8 11.2L3.5 13.75V2.25Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path d="M9.75 2.25V4.8H12.5" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
              </svg>
            </span>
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
            Tìm bài học, bài tập, phòng thí nghiệm, thuật ngữ hoặc nguồn tài liệu
          </label>
          <Search className="workspace-search-icon" size={16} strokeWidth={1.5} aria-hidden="true" />
          <input
            id="global-curriculum-search"
            ref={searchRef}
            type="search"
            aria-label="Tìm bài học, bài tập, phòng thí nghiệm, thuật ngữ hoặc nguồn tài liệu"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Tìm bài học, bài tập, lab, thuật ngữ"
          />
          <kbd className="workspace-search-keycap" aria-hidden="true">/</kbd>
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
                        <ChevronRight size={15} strokeWidth={1.5} aria-hidden="true" />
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
            {mobileSearchOpen ? <X size={19} strokeWidth={1.5} aria-hidden="true" /> : <Search size={18} strokeWidth={1.5} aria-hidden="true" />}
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
                <Icon size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="workspace-body">
        <aside className="workspace-rail">
          <NavMenu pathname={pathname} collapsed={railCollapsed} />
          <button
            type="button"
            onClick={toggleRail}
            className="workspace-rail-toggle"
            aria-expanded={!railCollapsed}
            aria-label={railCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            title={railCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn khi code'}
          >
            {railCollapsed ? (
              <PanelLeftOpen size={15} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={15} strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>Thu gọn thanh bên</span>
          </button>
        </aside>
        <main id="main-content" tabIndex={-1} className="workspace-main">
          {children}
        </main>
      </div>

      <dialog
        ref={drawerRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        className="nav-drawer-dialog"
        aria-label="Trình đơn điều hướng"
      >
        <div className="workspace-drawer-heading">
          <span>AI Forge</span>
          <button
            type="button"
            onClick={() => drawerRef.current?.close()}
            className="workspace-icon-button"
            aria-label="Đóng trình đơn"
          >
            <X size={19} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
        <NavMenu pathname={pathname} onNavigate={() => drawerRef.current?.close()} />
      </dialog>
    </div>
  );
}
