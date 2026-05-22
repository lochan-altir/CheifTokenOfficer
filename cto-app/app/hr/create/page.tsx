'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function HRCreateRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/hr/setup'); }, [router]);
  return null;
}
