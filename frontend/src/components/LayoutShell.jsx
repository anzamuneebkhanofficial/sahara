'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { DashboardShell } from '@/components/DashboardShell';

function RouteGuard({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    const isDashboardRoute = pathname.startsWith('/dashboard');
    const isAuthRoute = pathname.startsWith('/auth');
    const isAdminAuthRoute = pathname === '/auth/admin/login';

    // 1. Not authenticated -> protect dashboard
    if (isDashboardRoute && !user) {
      router.push(`/auth/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    // 2. Already authenticated -> prevent visiting auth pages
    if (isAuthRoute && !isAdminAuthRoute && user) {
      if (user.role === 'ORGANIZATION') {
        router.push('/dashboard/organization');
      } else if (user.role === 'ADMIN') {
        router.push('/dashboard/admin');
      } else {
        router.push('/dashboard/volunteer');
      }
      return;
    }

    // 3. Role enforcement across dashboards
    if (user && isDashboardRoute) {
      if (pathname.startsWith('/dashboard/volunteer') && user.role !== 'VOLUNTEER') {
        router.push(user.role === 'ORGANIZATION' ? '/dashboard/organization' : '/dashboard/admin');
      } else if (pathname.startsWith('/dashboard/organization') && user.role !== 'ORGANIZATION') {
        router.push(user.role === 'VOLUNTEER' ? '/dashboard/volunteer' : '/dashboard/admin');
      } else if (pathname.startsWith('/dashboard/admin') && user.role !== 'ADMIN') {
        router.push(user.role === 'ORGANIZATION' ? '/dashboard/organization' : '/dashboard/volunteer');
      }
    }
  }, [pathname, user, loading, router]);

  const isAuthPage = pathname.startsWith('/auth');
  const isDashboardPage = pathname.startsWith('/dashboard');

  if (isDashboardPage) {
    return <DashboardShell>{children}</DashboardShell>;
  }

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-[var(--color-surface-muted)]">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <div id="main-content" className="min-h-screen" tabIndex="-1">{children}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-canvas)] text-[var(--color-text-primary)]">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Navbar />
      <div id="main-content" className="flex-1" tabIndex="-1">{children}</div>
      <Footer />
    </div>
  );
}

export function LayoutShell({ children }) {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-[#F8FAFD]" />}>
      <RouteGuard>{children}</RouteGuard>
    </React.Suspense>
  );
}
