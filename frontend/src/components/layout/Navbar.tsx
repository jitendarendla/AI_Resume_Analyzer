'use client';

import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const { user, token, logoutUser } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Upload', href: '/upload', icon: Upload },
    { name: 'Candidates', href: '/candidates', icon: Users },
    { name: 'Reports', href: '/reports', icon: FileSpreadsheet },
    { name: 'History', href: '/history', icon: History },
  ];

  if (mounted && user?.is_admin) {
    navItems.push({ name: 'Server', href: '/admin', icon: Server });
  }

  const isAuthed = mounted && Boolean(token);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-[#0f0f10] border-b border-[rgba(237,237,237,0.08)]">
      <div className="max-w-[1440px] mx-auto h-full px-6 flex items-center justify-between gap-6">
        {/* Brand mark + wordmark */}
        <div className="flex items-center gap-8">
          <Link
            href={isAuthed ? '/dashboard' : '/'}
            className="flex items-center gap-2.5 text-[#ededed] hover:opacity-90 transition-opacity duration-150"
          >
            <span className="w-7 h-7 rounded-md bg-[#19191b] border border-[rgba(237,237,237,0.12)] flex items-center justify-center shrink-0">
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="text-[#ededed]"
              >
                <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5 6h6M5 9h6M5 12h3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </span>
            <span className="text-[15px] font-medium tracking-normal text-[#ededed]">
              AI Resume Analyzer
            </span>
          </Link>

          {/* Desktop Navigation */}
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
                        ? 'bg-[#232325] text-[#ededed] font-medium border border-[rgba(237,237,237,0.08)]'
                        : 'text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#19191b] font-normal'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#85858b] shrink-0" strokeWidth={1.5} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {isAuthed && user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="h-9 px-3 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.08)] hover:border-[rgba(237,237,237,0.16)] text-[13px] text-[#ededed] flex items-center gap-2 transition-colors duration-150 cursor-pointer"
              >
                <span className="w-5 h-5 rounded bg-[#232325] text-[#ededed] text-[11px] font-medium flex items-center justify-center">
                  {(user.full_name || user.name || 'R').charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[140px] truncate font-medium">
                  {user.full_name || user.name || 'Recruiter'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.12)] p-1.5 z-50 shadow-lg">
                  <div className="px-3 py-2.5 border-b border-[rgba(237,237,237,0.08)] mb-1">
                    <p className="text-[13px] font-medium text-[#ededed] truncate">
                      {user.full_name || user.name}
                    </p>
                    <p className="text-[12px] text-[#85858b] truncate">{user.email}</p>
                    {user.company && (
                      <p className="text-[12px] text-[#a1a1a6] mt-0.5 truncate">{user.company}</p>
                    )}
                  </div>

                  <Link
                    href="/change-password"
                    onClick={() => setMenuOpen(false)}
                    className="h-9 px-3 rounded-lg text-[13px] text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#232325] flex items-center gap-2.5 transition-colors duration-150"
                  >
                    <KeyRound className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                    <span>Change password</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      logoutUser();
                    }}
                    className="w-full h-9 px-3 rounded-lg text-[13px] text-[#e5484d] hover:bg-[#232325] flex items-center gap-2.5 transition-colors duration-150 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.5} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="text-[14px] text-[#a1a1a6] hover:text-[#ededed] px-2 py-1.5 transition-colors duration-150"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="h-9 px-4 rounded-lg bg-[#ededed] text-[#141415] hover:bg-white text-[13px] font-medium flex items-center transition-colors duration-150"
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
              className="md:hidden h-9 w-9 rounded-lg bg-[#19191b] border border-[rgba(237,237,237,0.08)] flex items-center justify-center text-[#a1a1a6] hover:text-[#ededed]"
            >
              {mobileOpen ? <X className="w-4 h-4" strokeWidth={1.5} /> : <Menu className="w-4 h-4" strokeWidth={1.5} />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {isAuthed && mobileOpen && (
        <div className="md:hidden bg-[#0f0f10] border-b border-[rgba(237,237,237,0.08)] px-4 py-3 space-y-1">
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
                    ? 'bg-[#232325] text-[#ededed] font-medium'
                    : 'text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#19191b]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
