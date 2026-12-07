'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: string;
  color?: 'indigo' | 'purple' | 'emerald' | 'cyan';
}

export default function StatCard({ title, value, subtitle, trend }: StatCardProps) {
  return (
    <div className="rounded-xl bg-white border border-[rgba(23,23,23,0.08)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-5 flex flex-col justify-between gap-3 hover-lift">
      <span className="text-[13px] text-[#525252] font-normal">{title}</span>
      <div className="flex items-baseline gap-2.5">
        <span className="text-[28px] leading-none font-medium text-[#171717] font-mono tabular-nums">
          {value}
        </span>
        {trend && (
          <span className="text-[12px] font-mono tabular-nums text-[#16a34a]">
            {trend}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="text-[12px] text-[#737373] leading-4">{subtitle}</p>
      )}
    </div>
  );
}
