'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { PublicAPI } from '@/lib/api';
import { CaseCard } from '@/components/CaseCard';
import { UserRound, MapPin, ArrowLeft, ShieldCheck } from 'lucide-react';

function VolunteerProfileContent() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadVolunteer() {
      try {
        const res = await PublicAPI.getVolunteerProfile(id);
        if (active) setProfile(res);
      } catch {
        if (active) setProfile(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) loadVolunteer();
    return () => { active = false; };
  }, [id]);

  if (loading) {
    return (
      <main className="container-shell space-y-5 py-12" aria-label="Loading volunteer profile">
        <div className="h-28 animate-pulse rounded-[24px] bg-[var(--color-surface-muted)]" />
        <div className="h-64 animate-pulse rounded-[24px] bg-[var(--color-surface-muted)]" />
      </main>
    );
  }

  if (!profile?.user) {
    return (
      <main className="container-shell py-20 text-center">
        <UserRound className="mx-auto h-10 w-10 text-[var(--color-blue)]" />
        <h1 className="mt-4 text-[22px] font-black">Volunteer profile not found</h1>
        <Link href="/cases" className="btn btn-primary mt-5"><ArrowLeft className="h-4 w-4" /> Return to cases</Link>
      </main>
    );
  }

  const { user, cases = [] } = profile;
  return (
    <main className="container-shell py-10">
      <Link href="/cases" className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-[14px] px-2 text-[13px] font-extrabold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]">
        <ArrowLeft className="h-4 w-4" /> All cases
      </Link>
      <section className="grid gap-6 rounded-[28px] border border-[var(--color-border)] bg-white p-6 shadow-[var(--shadow-2)] sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[18px] bg-[var(--color-surface-muted)] text-[var(--color-blue)]"><UserRound className="h-7 w-7" /></span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="break-words text-[24px] font-black">{user.name}</h1>
              <span className="status status-green"><ShieldCheck className="h-3.5 w-3.5" /> Registered volunteer</span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-[#365985]"><MapPin className="h-4 w-4 text-[var(--color-orange)]" />{user.city || 'Location not specified'}</p>
          </div>
        </div>
        <div className="rounded-[18px] bg-[var(--color-surface-muted)] px-6 py-4 sm:min-w-[155px]">
          <p className="text-[12px] font-bold text-[#365985]">Published cases</p>
          <p className="mt-1 text-[30px] font-black leading-9">{cases.length}</p>
        </div>
      </section>

      <section className="mt-9">
        <div className="mb-5">
          <p className="eyebrow">Community reporting</p>
          <h2 className="mt-2 text-[26px] font-black">Cases reported by {user.name}</h2>
        </div>
        {cases.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-[#abc0dc] bg-white p-12 text-center text-[13px] text-[#365985]">This volunteer has no published cases yet.</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cases.map((item) => <CaseCard key={item.id} item={item} />)}
          </div>
        )}
      </section>
    </main>
  );
}

export default function VolunteerProfilePage() {
  return (
    <Suspense fallback={<div className="container-shell py-16 text-center text-sm text-[#365985]">Loading volunteer profile…</div>}>
      <VolunteerProfileContent />
    </Suspense>
  );
}
