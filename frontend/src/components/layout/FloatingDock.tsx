'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard,
  Upload,
  Users,
  FileSpreadsheet,
  History,
} from 'lucide-react';

export default function FloatingDock() {
  const pathname = usePathname();
  const { token } = useAuth();

  if (!token) return null;

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Upload', href: '/upload', icon: Upload },
    { name: 'Candidates', href: '/candidates', icon: Users },
    { name: 'Reports', href: '/reports', icon: FileSpreadsheet },
    { name: 'History', href: '/history', icon: History },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white border-t border-[rgba(23,23,23,0.08)] px-2 flex items-center justify-around"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-1 px-2 py-1 rounded-md text-[11px] transition-colors duration-150 ${
              isActive ? 'text-[#171717] font-medium' : 'text-[#737373] hover:text-[#525252]'
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={1.5} />
            <span>{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
