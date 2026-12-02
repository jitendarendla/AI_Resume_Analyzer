'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed] flex items-center justify-center p-6">
      <p className="text-sm text-[#85858b]">Redirecting to dashboard</p>
    </div>
  );
}
