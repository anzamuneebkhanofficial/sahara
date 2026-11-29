'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import {
  Heart,
  LayoutDashboard,
  FileText,
  Plus,
  ClipboardCheck,
  LogOut,
  Menu,
  X,
  Building2,
  ShieldCheck,
  Users,
  Bookmark,
} from 'lucide-react';

const roleNavigation = {
  VOLUNTEER: [
    { label: 'Overview', href: '/dashboard/volunteer', icon: LayoutDashboard },
    { label: 'My cases', href: '/dashboard/volunteer#my-cases', icon: FileText, match: ['/dashboard/volunteer/cases/', '/dashboard/volunteer/edit/'] },
    { label: 'Report a case', href: '/dashboard/volunteer/new-case', icon: Plus },
  ],
  ORGANIZATION: [
    { label: 'Overview', href: '/dashboard/organization', icon: LayoutDashboard },
    { label: 'Active cases', href: '/dashboard/organization#active-cases', icon: ClipboardCheck, match: '/dashboard/organization/cases' },
    { label: 'Saved cases', href: '/dashboard/organization#saved-cases', icon: Bookmark },
    { label: 'Organization profile', href: '/dashboard/organization#organization-profile', icon: Building2 },
  ],
  ADMIN: [
    { label: 'Overview', href: '/dashboard/admin', icon: LayoutDashboard },
    { label: 'Case review', href: '/dashboard/admin#case-review', icon: ShieldCheck },
    { label: 'Volunteers', href: '/dashboard/admin#volunteers', icon: Users },
    { label: 'Organizations', href: '/dashboard/admin#organizations', icon: Building2 },
    { label: 'Reports', href: '/dashboard/admin#reports', icon: FileText },
    { label: 'Activity log', href: '/dashboard/admin#audit-logs', icon: ClipboardCheck },
  ],
};

function Brand() {
  return (
    <Link href="/" className="dashboard-brand" aria-label="Sahara public home">
      <span className="dashboard-brand-mark"><Heart aria-hidden="true" /></span>
      <span>Sahara</span>
    </Link>
  );
}

export function DashboardShell({ children }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const role = user?.role || 'VOLUNTEER';
  const navigation = roleNavigation[role] || roleNavigation.VOLUNTEER;
  const roleLabel = role === 'ORGANIZATION' ? 'Organization workspace' : role === 'ADMIN' ? 'Admin workspace' : 'Volunteer workspace';

  const sidebar = (
    <>
      <div className="dashboard-sidebar-top">
        <Brand />
        <div className="dashboard-profile">
          <span className="dashboard-avatar" aria-hidden="true">
            {user?.name?.trim()?.charAt(0)?.toUpperCase() || <Building2 aria-hidden="true" />}
          </span>
          <span className="dashboard-profile-copy">
            <strong>{user?.name || 'Sahara member'}</strong>
            <small>{roleLabel}</small>
          </span>
        </div>
      </div>
      <nav className="dashboard-nav" aria-label="Dashboard navigation">
        <p className="dashboard-nav-label">Workspace</p>
        {navigation.map((item) => {
          const Icon = item.icon;
          const matchPaths = Array.isArray(item.match) ? item.match : item.match ? [item.match] : [];
          const active = pathname === item.href || matchPaths.some((path) => pathname.startsWith(path));
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`dashboard-nav-link${active ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="dashboard-sidebar-bottom">
        <Link href="/" className="dashboard-nav-link">
          <Heart aria-hidden="true" />
          <span>Public website</span>
        </Link>
        <button type="button" className="dashboard-nav-link dashboard-logout" onClick={logout}>
          <LogOut aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="dashboard-layout">
      <a className="skip-link" href="#dashboard-content">Skip to dashboard content</a>
      <aside className="dashboard-sidebar">{sidebar}</aside>
      <div className="dashboard-mobile-bar">
        <Brand />
        <button
          type="button"
          className="dashboard-menu-toggle"
          aria-label={mobileOpen ? 'Close dashboard navigation' : 'Open dashboard navigation'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      {mobileOpen && (
        <button className="dashboard-backdrop" type="button" aria-label="Close dashboard navigation" onClick={() => setMobileOpen(false)} />
      )}
      <aside className={`dashboard-mobile-sidebar${mobileOpen ? ' is-open' : ''}`} aria-hidden={!mobileOpen} inert={!mobileOpen}>
        {sidebar}
      </aside>
      <div id="dashboard-content" className="dashboard-main" tabIndex="-1">
        {children}
      </div>
    </div>
  );
}
