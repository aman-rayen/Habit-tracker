import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Cloud,
  CloudOff,
  Flower2,
  FolderOpen,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { resendVerificationEmail } from '../../services/auth/authService';
import type { RouteKey } from '../../types';
import { cn } from '../../lib/utils';

export interface NavItem {
  key: RouteKey;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { key: 'habits', label: 'Habits', shortLabel: 'Habits', icon: CheckCircle2 },
  { key: 'tasks', label: 'Weekly Tasks', shortLabel: 'Tasks', icon: CalendarDays },
  { key: 'goals', label: 'Goals', shortLabel: 'Goals', icon: Target },
  { key: 'resources', label: 'Resources', shortLabel: 'Library', icon: FolderOpen },
  { key: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
  { key: 'focus', label: 'Focus', shortLabel: 'Focus', icon: Timer },
  { key: 'journal', label: 'Journal', shortLabel: 'Journal', icon: BookOpen },
  { key: 'garden', label: 'Virtual Garden', shortLabel: 'Garden', icon: Flower2 },
  { key: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_KEYS: RouteKey[] = ['dashboard', 'habits', 'tasks', 'garden'];

export function AppShell({
  activeRoute,
  onNavigate,
  children,
}: {
  activeRoute: RouteKey;
  onNavigate: (route: RouteKey) => void;
  children: React.ReactNode;
}) {
  const {
    profile,
    isDemoMode,
    isEmailUnverified,
    syncStatus,
    syncNow,
    exitSession,
    toasts,
    dismissToast,
    pushToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeItem = NAV_ITEMS.find((i) => i.key === activeRoute) || NAV_ITEMS[0];

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      pushToast('Verification email sent', 'Check your inbox, then reload to enable cloud sync.', 'success');
    } catch {
      pushToast('Could not resend right now', 'Please wait a moment and try again.', 'warning');
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4EA] text-[#223027] flex flex-col lg:flex-row">
      {/* Desktop Fixed Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#FCFBF6] border-r border-[#E4DFCF] z-30"
      >
        <div className="px-6 pt-6 pb-5 flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[#34483C] text-[#F7F4EA] flex items-center justify-center shrink-0">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-[#223027] font-display whitespace-nowrap">
            Verdant
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-[#E8F0E5] text-[#223027] font-semibold'
                    : 'text-[#54655B] hover:bg-[#F3EFE2] hover:text-[#223027]'
                )}
              >
                <Icon
                  className={cn(
                    'h-[18px] w-[18px] shrink-0',
                    active ? 'text-[#34483C]' : 'text-[#6D7E73]'
                  )}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sync & Account Footer */}
        <div className="p-4 border-t border-[#ECE7DA] space-y-3">
          <div className="flex items-center justify-between text-xs text-[#5C6B61]">
            <div className="flex items-center gap-2 min-w-0">
              {syncStatus.isOnline ? (
                <Cloud className="h-4 w-4 text-[#6C8A63] shrink-0" />
              ) : (
                <CloudOff className="h-4 w-4 text-[#B57352] shrink-0" />
              )}
              <span className="truncate">
                {!syncStatus.isOnline
                  ? `Offline · ${syncStatus.pendingWrites} queued`
                  : isDemoMode
                  ? 'Local Sample Mode'
                  : syncStatus.pendingWrites > 0
                  ? `Syncing (${syncStatus.pendingWrites})`
                  : 'Cloud synced'}
              </span>
            </div>
            {syncStatus.isOnline && !isDemoMode && (
              <button
                type="button"
                onClick={syncNow}
                aria-label="Sync with cloud now"
                className="p-1.5 rounded-lg hover:bg-[#EFECE0] text-[#5C6B61] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#223027] truncate">
                {profile?.displayName || 'Personal Account'}
              </p>
              <p className="text-[11px] text-[#6B7A70] truncate">
                {isDemoMode ? 'Sample preview' : profile?.email || ''}
              </p>
            </div>
            <button
              type="button"
              onClick={exitSession}
              aria-label="Log out"
              title="Log out"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#5C6B61] hover:bg-[#EFECE0] hover:text-[#223027] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Sticky Header (52px — well within 15% mobile sticky budget) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-[#FCFBF6]/95 backdrop-blur-md border-b border-[#E4DFCF] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-7 w-7 rounded-lg bg-[#34483C] text-[#F7F4EA] flex items-center justify-center shrink-0">
            <Leaf className="h-4 w-4" />
          </div>
          <span className="font-display font-semibold text-base text-[#223027] truncate">
            {activeItem.label}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#5C6B61] flex items-center gap-1 whitespace-nowrap">
            {syncStatus.isOnline ? (
              <Cloud className="h-3.5 w-3.5 text-[#6C8A63]" />
            ) : (
              <CloudOff className="h-3.5 w-3.5 text-[#B57352]" />
            )}
            <span>{syncStatus.isOnline ? (isDemoMode ? 'Local' : 'Synced') : 'Offline'}</span>
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open all sections menu"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#223027] hover:bg-[#EFECE0] cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-12 min-w-0">
        {isEmailUnverified && (
          <div className="bg-[#F9ECE4] border-b border-[#E9BFA7] px-4 sm:px-8 py-3 text-xs text-[#4A2E1F] flex flex-wrap items-center justify-between gap-3">
            <span>
              Please verify your email address to activate cloud sync across devices. Until then, your entries are saved locally on this device.
            </span>
            <button
              type="button"
              onClick={handleResendVerification}
              className="font-semibold underline hover:no-underline cursor-pointer whitespace-nowrap"
            >
              Resend verification email
            </button>
          </div>
        )}

        {isDemoMode && (
          <div className="bg-[#E8F0E5]/70 border-b border-[#D2E0CD] px-4 sm:px-8 py-2.5 text-xs text-[#2B3E31] flex flex-wrap items-center justify-between gap-2">
            <span>
              Viewing sample workspace (saved locally in this browser). Sign in with your Firebase account to sync across Android and laptop.
            </span>
            <button
              type="button"
              onClick={exitSession}
              className="font-semibold text-[#34483C] underline hover:no-underline cursor-pointer whitespace-nowrap"
            >
              Switch to Cloud Sign-In
            </button>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (58px + safe area — ergonomic thumb zone) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FCFBF6]/95 backdrop-blur-md border-t border-[#E4DFCF] pb-safe"
      >
        <div className="grid grid-cols-5 h-[58px] items-center">
          {MOBILE_PRIMARY_KEYS.map((key) => {
            const item = NAV_ITEMS.find((n) => n.key === key)!;
            const Icon = item.icon;
            const active = activeRoute === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                className={cn(
                  'flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 transition-colors cursor-pointer',
                  active ? 'text-[#34483C] font-semibold' : 'text-[#6D7E73]'
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[11px] leading-none">{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={cn(
              'flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 transition-colors cursor-pointer',
              !MOBILE_PRIMARY_KEYS.includes(activeRoute)
                ? 'text-[#34483C] font-semibold'
                : 'text-[#6D7E73]'
            )}
          >
            <Menu className="h-5 w-5" />
            <span className="text-[11px] leading-none">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Full Section Sheet */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#223027]/40 backdrop-blur-[2px] flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-full rounded-t-3xl bg-[#FCFBF6] border-t border-[#E4DFCF] p-5 pb-safe max-h-[82vh] overflow-y-auto">
            <div className="w-10 h-1 rounded-full bg-[#D5CEBC] mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold text-base text-[#223027]">All Sections</h2>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5C6B61] hover:bg-[#EFECE0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onNavigate(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 min-h-[48px] rounded-xl text-sm font-medium text-left transition-colors cursor-pointer',
                      active
                        ? 'bg-[#E8F0E5] text-[#223027] font-semibold'
                        : 'bg-[#F7F4EA] text-[#44564B]'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                exitSession();
              }}
              className="mt-4 w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-[#DDD6C4] text-sm font-medium text-[#5C6B61] hover:bg-[#EFECE0]"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={cn(
                'rounded-2xl border px-4 py-3 shadow-md bg-[#FCFBF6] flex items-start justify-between gap-3',
                toast.tone === 'success' && 'border-[#A8BFA0]',
                toast.tone === 'warning' && 'border-[#E9BFA7]',
                toast.tone === 'error' && 'border-[#D9887D]',
                toast.tone === 'info' && 'border-[#DDD6C4]'
              )}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#223027]">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs text-[#5C6B61] mt-0.5 leading-snug">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-[#6D7E73] hover:text-[#223027] p-1 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
