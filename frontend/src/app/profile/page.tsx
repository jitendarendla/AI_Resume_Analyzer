'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#171717] flex items-center justify-center p-6">
      <p className="text-sm text-[#737373]">Redirecting to dashboard</p>
    </div>
  );
}
