'use client';

import React, { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard,
  Upload,
  Users,
  FileSpreadsheet,
  History,
  Server,
  KeyRound,
  LogOut,
  Menu,
  X,
  ChevronDown,
  User,
  Home,
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const { user, token, logoutUser } = useAuth();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Upload', href: '/upload', icon: Upload },
    { name: 'Candidates', href: '/candidates', icon: Users },
    { name: 'Reports', href: '/reports', icon: FileSpreadsheet },
    { name: 'History', href: '/history', icon: History },
  ];

  const isAuthorizedAdmin =
    Boolean(user?.is_admin) && user?.email?.trim().toLowerCase() === 'jitendarendla@gmail.com';

  if (mounted && isAuthorizedAdmin) {
    navItems.push({ name: 'Server', href: '/admin', icon: Server });
  }

  const isAuthed = mounted && Boolean(token);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-white border-b border-[rgba(23,23,23,0.08)]">
      <div className="max-w-[1440px] mx-auto h-full px-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-8">
          <Link
            href={isAuthed ? '/dashboard' : '/'}
            className="flex items-center gap-2.5 text-[#171717] hover:opacity-85 transition-opacity duration-150"
          >
            <img
              src="/logo.png"
              alt="AI Resume Analyzer logo"
              className="w-7 h-7 rounded-md object-cover shrink-0 border border-[rgba(23,23,23,0.1)]"
            />
            <span className="text-[15px] font-medium tracking-normal text-[#171717]">
              AI Resume Analyzer
            </span>
          </Link>

          {isAuthed && (
            <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`h-9 px-3 rounded-lg text-[14px] flex items-center gap-2 transition-colors duration-150 ${
                      isActive
                        ? 'bg-[#f4f4f5] text-[#171717] font-medium border border-[rgba(23,23,23,0.08)]'
                        : 'text-[#525252] hover:text-[#171717] hover:bg-[#fafafa] font-normal'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#737373] shrink-0" strokeWidth={1.5} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {isAuthed && user ? (
            <>
              <Link
                href="/home"
                aria-label="Home page"
                title="Home"
                className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors duration-150 ${
                  pathname === '/' || pathname === '/home'
                    ? 'bg-[#f4f4f5] border-[rgba(23,23,23,0.16)] text-[#171717]'
                    : 'bg-white border-[rgba(23,23,23,0.12)] hover:bg-[#f4f4f5] text-[#525252] hover:text-[#171717]'
                }`}
              >
                <Home className="w-4 h-4" strokeWidth={1.5} />
              </Link>

              <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="h-9 px-3 rounded-lg bg-white border border-[rgba(23,23,23,0.12)] hover:bg-[#f4f4f5] text-[13px] text-[#171717] flex items-center gap-2 transition-colors duration-150 cursor-pointer"
              >
                <span className="w-5 h-5 rounded bg-[#171717] text-white text-[11px] font-medium flex items-center justify-center">
                  {(user.full_name || user.name || 'R').charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[140px] truncate font-medium">
                  {user.full_name || user.name || 'Recruiter'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#737373]" strokeWidth={1.5} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white border border-[rgba(23,23,23,0.1)] p-1.5 z-50 shadow-[0_8px_24px_rgba(0,0,0,0.08)] animate-pop-in">
                  <div className="px-3 py-2.5 border-b border-[rgba(23,23,23,0.08)] mb-1">
                    <p className="text-[13px] font-medium text-[#171717] truncate">
                      {user.full_name || user.name}
                    </p>
                    <p className="text-[12px] text-[#737373] truncate">{user.email}</p>
                    {user.company && (
                      <p className="text-[12px] text-[#525252] mt-0.5 truncate">{user.company}</p>
                    )}
                  </div>

                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="h-9 px-3 rounded-lg text-[13px] text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5] flex items-center gap-2.5 transition-colors duration-150"
                  >
                    <User className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                    <span>Profile</span>
                  </Link>

                  <Link
                    href="/change-password"
                    onClick={() => setMenuOpen(false)}
                    className="h-9 px-3 rounded-lg text-[13px] text-[#525252] hover:text-[#171717] hover:bg-[#f4f4f5] flex items-center gap-2.5 transition-colors duration-150"
                  >
                    <KeyRound className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                    <span>Change password</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logoutUser();
                    }}
                    className="w-full h-9 px-3 rounded-lg text-[13px] text-[#dc2626] hover:bg-[#fef2f2] flex items-center gap-2.5 transition-colors duration-150 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.5} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="text-[14px] text-[#525252] hover:text-[#171717] px-2 py-1.5 transition-colors duration-150"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="h-9 px-4 rounded-lg bg-[#171717] text-white hover:bg-[#262626] text-[13px] font-medium flex items-center transition-colors duration-150"
              >
                Create account
              </Link>
            </div>
          )}

          {isAuthed && (
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden h-9 w-9 rounded-lg bg-white border border-[rgba(23,23,23,0.12)] flex items-center justify-center text-[#525252] hover:text-[#171717]"
            >
              {mobileOpen ? <X className="w-4 h-4" strokeWidth={1.5} /> : <Menu className="w-4 h-4" strokeWidth={1.5} />}
            </button>
          )}
        </div>
      </div>

      {isAuthed && mobileOpen && (
        <div className="md:hidden bg-white border-b border-[rgba(23,23,23,0.08)] px-4 py-3 space-y-1 shadow-sm">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`h-10 px-3 rounded-lg text-[14px] flex items-center gap-2.5 ${
                  isActive
                    ? 'bg-[#f4f4f5] text-[#171717] font-medium'
                    : 'text-[#525252] hover:text-[#171717] hover:bg-[#fafafa]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
