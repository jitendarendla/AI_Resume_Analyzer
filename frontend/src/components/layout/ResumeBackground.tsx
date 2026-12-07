import React from 'react';

export default function ResumeBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {/* Subtle tiled resume-sheet motif across the canvas */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.045]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="resume-tile" width="180" height="200" patternUnits="userSpaceOnUse">
            <g transform="translate(56, 52) rotate(-8 34 44)" fill="none" stroke="#171717" strokeWidth="1.2">
              {/* Document outline with folded corner */}
              <path d="M6 2 H48 L64 18 V84 A4 4 0 0 1 60 88 H6 A4 4 0 0 1 2 84 V6 A4 4 0 0 1 6 2 Z" />
              <path d="M48 2 V18 H64" />
              {/* Candidate avatar circle & shoulders */}
              <circle cx="20" cy="26" r="6" />
              <path d="M11 40 C11 35 29 35 29 40" />
              {/* Name & title lines */}
              <line x1="34" y1="24" x2="54" y2="24" />
              <line x1="34" y1="32" x2="50" y2="32" stroke="#2563eb" />
              {/* Resume body lines */}
              <line x1="12" y1="52" x2="54" y2="52" />
              <line x1="12" y1="60" x2="48" y2="60" />
              <line x1="12" y1="68" x2="52" y2="68" />
              <line x1="12" y1="76" x2="36" y2="76" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#resume-tile)" />
      </svg>

      {/* Editorial large resume symbol watermark anchored right */}
      <svg
        viewBox="0 0 320 400"
        className="hidden md:block absolute -right-10 top-24 w-[360px] lg:w-[440px] h-auto opacity-[0.05] text-[#171717] animate-float-slow"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M28 12 H224 L292 80 V372 C292 380.837 284.837 388 276 388 H28 C19.163 388 12 380.837 12 372 V28 C12 19.163 19.163 12 28 12 Z"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path d="M224 12 V80 H292" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
        {/* Profile badge */}
        <circle cx="76" cy="96" r="24" stroke="currentColor" strokeWidth="3" />
        <path d="M44 148 C44 129 108 129 108 148" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        {/* Header block */}
        <line x1="126" y1="84" x2="210" y2="84" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <line x1="126" y1="108" x2="246" y2="108" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
        <line x1="126" y1="130" x2="196" y2="130" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        {/* Experience sections */}
        <line x1="44" y1="186" x2="112" y2="186" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
        <line x1="44" y1="210" x2="260" y2="210" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="44" y1="232" x2="236" y2="232" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="44" y1="254" x2="248" y2="254" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        {/* Skills tags */}
        <rect x="44" y="294" width="62" height="24" rx="6" stroke="currentColor" strokeWidth="2.5" />
        <rect x="118" y="294" width="74" height="24" rx="6" stroke="currentColor" strokeWidth="2.5" />
        <rect x="204" y="294" width="56" height="24" rx="6" stroke="#2563eb" strokeWidth="2.5" />
        <line x1="44" y1="346" x2="188" y2="346" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>

      {/* Balancing smaller resume symbol anchored bottom-left */}
      <svg
        viewBox="0 0 240 300"
        className="hidden lg:block absolute -left-8 bottom-8 w-[260px] h-auto opacity-[0.04] text-[#171717] -rotate-6 animate-float-slow-reverse"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M20 10 H168 L220 62 V278 C220 284.627 214.627 290 208 290 H20 C13.373 290 8 284.627 8 278 V22 C8 15.373 13.373 10 20 10 Z"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <path d="M168 10 V62 H220" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="58" cy="74" r="18" stroke="currentColor" strokeWidth="2.5" />
        <path d="M34 112 C34 98 82 98 82 112" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="96" y1="68" x2="164" y2="68" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <line x1="96" y1="88" x2="184" y2="88" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="34" y1="148" x2="192" y2="148" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="34" y1="170" x2="174" y2="170" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="34" y1="192" x2="186" y2="192" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="34" y="224" width="52" height="20" rx="5" stroke="currentColor" strokeWidth="2.2" />
        <rect x="96" y="224" width="60" height="20" rx="5" stroke="#2563eb" strokeWidth="2.2" />
      </svg>
    </div>
  );
}
