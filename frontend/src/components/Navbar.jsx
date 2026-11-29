'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { Heart, LogIn, LogOut, LayoutDashboard, Plus, Menu, X } from 'lucide-react';

export function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const navLinks = [
    { name: 'Cases', href: '/cases' },
    { name: 'Organizations', href: '/organizations' },
    { name: 'How it works', href: '/about' },
  ];
  const dashboardHref = user?.role === 'ADMIN'
    ? '/dashboard/admin'
    : user?.role === 'ORGANIZATION'
      ? '/dashboard/organization'
      : '/dashboard/volunteer';

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--color-border)] bg-white/95 backdrop-blur">
      <div className="container-shell flex h-[76px] items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Sahara home">
          <span className="grid h-10 w-10 place-items-center rounded-[16px] bg-[var(--color-navy)]">
            <Heart className="h-5 w-5 fill-[var(--color-orange)] text-[var(--color-orange)]" />
          </span>
          <span className="text-[21px] font-black tracking-[-0.04em] text-[var(--color-navy)]">Sahara</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-[13px] font-bold transition-colors ${
                pathname === link.href ? 'text-[var(--color-blue)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-blue)]'
              }`}
            >
              {link.name}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          {isAuthenticated ? (
            <>
              {user?.role === 'VOLUNTEER' && (
                <Link href="/dashboard/volunteer/new-case" className="btn btn-orange !min-h-[42px] !px-4 !text-[13px]">
                  <Plus className="h-4 w-4" /> Report case
                </Link>
              )}
              <Link href={dashboardHref} className="btn btn-outline !min-h-[42px] !px-4 !text-[13px]">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
              <button onClick={logout} className="grid h-[42px] w-[42px] place-items-center rounded-[16px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]" aria-label="Sign out">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="btn btn-outline !min-h-[42px] !px-4 !text-[13px]">
                <LogIn className="h-4 w-4" /> Sign in
              </Link>
              <Link href="/auth/register" className="btn btn-primary !min-h-[42px] !px-4 !text-[13px]">Join Sahara</Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((open) => !open)}
          className="grid h-[42px] w-[42px] place-items-center rounded-[16px] text-[var(--color-navy)] hover:bg-[var(--color-surface-muted)] md:hidden"
          aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--color-border)] bg-white px-4 pb-5 md:hidden">
          <nav className="container-shell flex flex-col py-3" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)} className="border-b border-[var(--color-border)] py-3 text-sm font-bold">
                {link.name}
              </Link>
            ))}
            {isAuthenticated ? (
              <div className="grid grid-cols-2 gap-2 pt-4">
                <Link href={dashboardHref} onClick={() => setMobileOpen(false)} className="btn btn-outline">Dashboard</Link>
                <button onClick={() => { setMobileOpen(false); logout(); }} className="btn btn-outline">Sign out</button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-4">
                <Link href="/auth/login" onClick={() => setMobileOpen(false)} className="btn btn-outline">Sign in</Link>
                <Link href="/auth/register" onClick={() => setMobileOpen(false)} className="btn btn-primary">Join Sahara</Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
