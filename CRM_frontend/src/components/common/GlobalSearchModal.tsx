import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  Building2,
  Contact2,
  Users2,
  Briefcase,
  Headphones,
  GraduationCap,
  CalendarDays,
  CalendarCheck,
  UserCog,
  Key,
  LayoutGrid,
} from 'lucide-react';
import { searchService, type GlobalSearchResults, type SearchHit } from '../../services/searchService';
import { usePermission } from '../../hooks/usePermission';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SEARCHABLE_PAGES: Array<{
  title: string;
  subtitle: string;
  route: string;
  permission?: string;
  role?: string;
}> = [
  { title: 'Dashboard', subtitle: 'CRM Overview & Analytics', route: '/dashboard' },
  { title: 'Leads Pipeline', subtitle: 'Lead Management', route: '/leads', permission: 'leads.view' },
  { title: 'Deals & Opportunities', subtitle: 'Sales Pipeline', route: '/opportunities', permission: 'opportunities.view' },
  { title: 'Corporate Accounts', subtitle: 'Organizations & Tenants', route: '/accounts', permission: 'accounts.view' },
  { title: 'Contacts Directory', subtitle: 'Stakeholder Contacts', route: '/contacts', permission: 'contacts.view' },
  { title: 'Support Tickets', subtitle: 'Customer Support Queue', route: '/tickets', permission: 'tickets.view' },
  { title: 'Programs & Cohorts', subtitle: 'Incubation & Training', route: '/programs', permission: 'programs.view' },
  { title: 'Events & Demo Days', subtitle: 'Ecosystem Events', route: '/events', permission: 'events.view' },
  { title: 'Activities & Tasks', subtitle: 'Scheduled Follow-Ups', route: '/activities', permission: 'activities.view' },
  { title: 'Customer Communications', subtitle: 'Interaction Logs', route: '/communications', permission: 'communications.view' },
  { title: 'User Management', subtitle: 'Team & IAM Accounts', route: '/users', permission: 'users.view' },
  { title: 'Role Management', subtitle: 'Roles & Permissions', route: '/roles', permission: 'roles.view' },
  { title: 'Pipeline Stages', subtitle: 'Administration', route: '/pipeline-stages', role: 'System Administrator' },
  { title: 'Escalation Policies', subtitle: 'Ticket SLA Rules', route: '/escalations', role: 'System Administrator' },
  { title: 'Business Hours & Holidays', subtitle: 'Operating Calendar', route: '/business-hours', role: 'System Administrator' },
  { title: 'Ticket Categories', subtitle: 'Support Taxonomy', route: '/ticket-categories', role: 'System Administrator' },
  { title: 'System Audit Logs', subtitle: 'Security & Change History', route: '/audit-logs', role: 'System Administrator' },
];

const CATEGORY_META: Array<{
  key: keyof GlobalSearchResults;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'accounts', label: 'Accounts', icon: Building2 },
  { key: 'contacts', label: 'Contacts', icon: Contact2 },
  { key: 'leads', label: 'Leads', icon: Users2 },
  { key: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { key: 'tickets', label: 'Support Tickets', icon: Headphones },
  { key: 'programs', label: 'Programs', icon: GraduationCap },
  { key: 'events', label: 'Events', icon: CalendarDays },
  { key: 'activities', label: 'Activities', icon: CalendarCheck },
  { key: 'users', label: 'Users', icon: UserCog },
  { key: 'roles', label: 'Roles', icon: Key },
];

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { can, hasRole } = usePermission();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResults | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults(null);
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!isOpen || trimmed.length < 1) {
      setResults(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);

    const timer = setTimeout(async () => {
      try {
        const data = await searchService.search(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setResults(data);
          setActiveIndex(0);
          setIsSearching(false);
        }
      } catch (err: unknown) {
        if (!controller.signal.aborted) {
          console.error('Global search failed:', err);
          setResults(null);
          setIsSearching(false);
        }
      }
    }, 100);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen]);

  const flatItems = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];

    const list: Array<{
      key: string;
      route: string;
      categoryLabel: string;
      hit: SearchHit;
      icon: React.ComponentType<{ className?: string }>;
    }> = [];

    if (results) {
      CATEGORY_META.forEach((cat) => {
        (results[cat.key] || []).forEach((hit) => {
          list.push({
            key: `${cat.key}-${hit.id}`,
            route: hit.route,
            categoryLabel: cat.label,
            hit,
            icon: cat.icon,
          });
        });
      });
    }

    SEARCHABLE_PAGES.forEach((page) => {
      if (page.role && !hasRole(page.role)) return;
      if (page.permission && !can(page.permission)) return;
      if (
        page.title.toLowerCase().includes(trimmed) ||
        page.subtitle.toLowerCase().includes(trimmed)
      ) {
        list.push({
          key: `page-${page.route}`,
          route: page.route,
          categoryLabel: 'Page',
          hit: { id: 0, title: page.title, subtitle: page.subtitle, route: page.route },
          icon: LayoutGrid,
        });
      }
    });

    return list;
  }, [query, results, can, hasRole]);

  const handleSelectRoute = (route: string) => {
    navigate(route);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (flatItems.length ? (prev + 1) % flatItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (flatItems.length ? (prev - 1 + flatItems.length) % flatItems.length : 0));
    } else if (e.key === 'Enter' && flatItems[activeIndex]) {
      e.preventDefault();
      handleSelectRoute(flatItems[activeIndex].route);
    }
  };

  if (!isOpen) return null;

  const trimmedQuery = query.trim();

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/50 backdrop-blur-[1px] flex items-start justify-center pt-16 sm:pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Input Bar */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200/80 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search records or pages..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              title="Clear"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-1.5 py-0.5 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            Esc
          </button>
        </div>

        {/* Prompt / Empty State */}
        {trimmedQuery.length === 0 && (
          <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
            Type a name, organization, email, ticket, role, or page.
          </div>
        )}

        {trimmedQuery.length > 0 && isSearching && flatItems.length === 0 && (
          <div className="px-4 py-3 text-xs text-slate-400">Searching...</div>
        )}

        {trimmedQuery.length > 0 && !isSearching && flatItems.length === 0 && (
          <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
            Nothing matches "{trimmedQuery}".
          </div>
        )}

        {/* Results List */}
        {flatItems.length > 0 && (
          <>
            <div className="max-h-[55vh] overflow-y-auto py-1.5 divide-y divide-slate-100/70 dark:divide-slate-800/50">
              {flatItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectRoute(item.route)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                      isActive
                        ? 'bg-slate-100 dark:bg-slate-800/80'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {item.hit.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.categoryLabel}
                        {item.hit.subtitle ? ` • ${item.hit.subtitle}` : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
              {flatItems.length} {flatItems.length === 1 ? 'result' : 'results'}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
