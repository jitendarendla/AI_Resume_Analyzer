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
    <div className="rounded-xl bg-[#19191b] border border-[rgba(237,237,237,0.08)] p-5 flex flex-col justify-between gap-3">
      <span className="text-[13px] text-[#a1a1a6] font-normal">{title}</span>
      <div className="flex items-baseline gap-2.5">
        <span className="text-[28px] leading-none font-medium text-[#ededed] font-mono tabular-nums">
          {value}
        </span>
        {trend && (
          <span className="text-[12px] font-mono tabular-nums text-[#4cc38a]">
            {trend}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="text-[12px] text-[#85858b] leading-4">{subtitle}</p>
      )}
    </div>
  );
}
