'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PublicAPI } from '@/lib/api';
import { ArrowRight, ShieldCheck, CheckCircle2, HeartHandshake, Users, Building2 } from 'lucide-react';
import { CaseCard } from '@/components/CaseCard';

export default function HomePage() {
  const [stats, setStats] = useState(null);
  const [recentCases, setRecentCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [casesError, setCasesError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setStatsError('');
    setCasesError('');
    Promise.allSettled([
      PublicAPI.getStats(),
      PublicAPI.getCases({ limit: 3 }),
    ]).then(([statsResult, casesResult]) => {
      if (!active) return;
      if (statsResult.status === 'fulfilled' && statsResult.value?.stats) {
        setStats(statsResult.value.stats);
      } else {
        setStats(null);
        setStatsError(statsResult.status === 'rejected'
          ? statsResult.reason.message
          : 'The statistics endpoint returned an empty response.');
      }
      if (casesResult.status === 'fulfilled' && Array.isArray(casesResult.value?.cases)) {
        setRecentCases(casesResult.value.cases);
      } else {
        setRecentCases([]);
        setCasesError(casesResult.status === 'rejected'
          ? casesResult.reason.message
          : 'The cases endpoint returned an invalid response.');
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [reload]);

  const retry = () => setReload((value) => value + 1);

  return (
    <div>
      <section className="overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]">
        <div className="container-shell grid min-h-[620px] items-center gap-10 py-14 lg:grid-cols-[0.92fr_1.08fr] lg:py-20">
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#bcd1ef] bg-white px-3 py-2 text-[12px] font-extrabold text-[var(--color-navy)]">
              <ShieldCheck className="h-4 w-4 text-[var(--color-blue)]" />
              Verified humanitarian reporting
            </div>
            <h1 className="display-title">Help should arrive before hope does.</h1>
            <p className="max-w-[570px] text-[18px] leading-[30px] text-[#365985]">
              Sahara turns local needs and social reports into verified cases that trusted organizations can act on.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/cases" className="btn btn-primary">Explore cases <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/auth/register" className="btn btn-outline">Join the network</Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-[13px] font-bold text-[var(--color-text-secondary)]">
              <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" /> Reviewed first</span>
              <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" /> Privacy-aware</span>
            </div>
          </div>

          <div className="relative min-h-[440px] lg:min-h-[500px]">
            <div className="absolute inset-y-8 left-12 right-0 overflow-hidden rounded-[40px] bg-[var(--color-navy)] shadow-[var(--shadow-3)]">
              <img
                src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=85"
                alt="Children receiving care and support"
                width="1200"
                height="900"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute bottom-0 left-0 w-[210px] rounded-[24px] border border-white/60 bg-white p-5 shadow-[var(--shadow-1)]">
              <p className="text-[12px] font-bold text-[#365985]">Cases on the platform</p>
              <p className="mt-1 text-[40px] font-black leading-[44px] text-[var(--color-navy)]">{loading ? '—' : statsError ? '!' : stats?.totalCases ?? '—'}</p>
              <div className="mt-3 flex items-center gap-2 text-[12px] font-extrabold text-[var(--color-success)]">
                <span className="h-2 w-2 rounded-full bg-[var(--color-success)]" /> Available for review
              </div>
            </div>
            <div className="absolute right-[-10px] top-0 rounded-[24px] bg-[var(--color-orange)] px-5 py-4 text-white shadow-[var(--shadow-2)]">
              <p className="text-[12px] font-extrabold">Human response</p>
              <p className="mt-1 text-[20px] font-black">Local to global</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--color-border)] bg-white">
        <div className="container-shell grid divide-y divide-[var(--color-border)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            { icon: Users, value: stats?.totalRegisteredUsers, label: 'Registered users' },
            { icon: Users, value: stats?.totalVerifiedVolunteers, label: 'Verified volunteers' },
            { icon: Building2, value: stats?.totalRegisteredOrganizations, label: 'Registered organizations' },
            { icon: Building2, value: stats?.totalVerifiedOrganizations, label: 'Verified organizations' },
            { icon: HeartHandshake, value: stats?.totalCases, label: 'Cases reported' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-4 py-7 sm:px-7 first:pl-0">
              <item.icon className="h-6 w-6 text-[var(--color-blue)]" />
              <div>
                <p className="text-[28px] font-black leading-8 text-[var(--color-navy)]">{loading ? '—' : statsError ? '!' : item.value ?? '—'}</p>
                <p className="text-[12px] font-bold text-[#365985]">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
        {statsError && (
          <div className="container-shell flex flex-wrap items-center justify-between gap-3 pb-5 text-[13px] text-[var(--color-error)]" role="alert">
            <span>Platform statistics are unavailable: {statsError}</span>
            <button type="button" onClick={retry} className="btn btn-outline !min-h-9 !px-3 !text-[12px]">Retry</button>
          </div>
        )}
      </section>

      <section className="section-pad">
        <div className="container-shell">
          <div className="grid gap-12 lg:grid-cols-[0.72fr_1.28fr]">
            <div>
              <p className="eyebrow">How Sahara works</p>
              <h2 className="section-title">One clear path from need to response.</h2>
              <p className="max-w-md text-[15px] leading-7 text-[#365985]">Sahara keeps evidence, review, and coordination in one accountable workflow.</p>
              <Link href="/about" className="btn btn-outline mt-7">See the process <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                ['01', 'Report', 'Add the story, location, and supporting evidence.'],
                ['02', 'Verify', 'Sahara administrators review authenticity and completeness.'],
                ['03', 'Coordinate', 'Verified organizations connect with the right case.'],
              ].map(([number, title, copy]) => (
                <article key={number} className="border-t-4 border-[var(--color-blue)] bg-white p-6 shadow-[var(--shadow-2)]">
                  <span className="text-[12px] font-black text-[var(--color-blue)]">{number}</span>
                  <h3 className="mt-10 text-[21px] font-black text-[var(--color-navy)]">{title}</h3>
                  <p className="mt-3 text-[13px] leading-6 text-[#365985]">{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad bg-white">
        <div className="container-shell">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Live directory</p>
              <h2 className="section-title">Cases seeking help</h2>
            </div>
            <Link href="/cases" className="hidden items-center gap-2 text-[13px] font-extrabold text-[var(--color-blue)] sm:flex">
              View all cases <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {loading ? (
            <div className="grid gap-5 md:grid-cols-3">
              {[1,2,3].map((n) => <div key={n} className="h-[330px] animate-pulse rounded-[24px] bg-[var(--color-surface-muted)]" />)}
            </div>
          ) : casesError ? (
            <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-12 text-center" role="alert">
              <h3 className="text-[18px] font-black">Cases could not be loaded</h3>
              <p className="mt-2 text-[13px] text-[#365985]">{casesError}</p>
              <button type="button" onClick={retry} className="btn btn-primary mt-5">Retry</button>
            </div>
          ) : recentCases.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-[#abc0dc] bg-[var(--color-surface-muted)] p-12 text-center">
              <HeartHandshake className="mx-auto h-8 w-8 text-[var(--color-blue)]" />
              <h3 className="mt-4 text-[18px] font-black">No published cases yet</h3>
              <p className="mt-2 text-[13px] text-[#365985]">New verified cases will appear here as they are reviewed.</p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-3">
              {recentCases.map((item) => <CaseCard key={item.id} item={item} />)}
            </div>
          )}
        </div>
      </section>

      <section className="bg-[var(--color-blue)] text-white">
        <div className="container-shell flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
          <div>
            <p className="text-[12px] font-black text-[#d7e6ff]">For organizations</p>
            <h2 className="mt-2 text-[30px] font-black leading-tight">A clearer queue of verified needs.</h2>
          </div>
          <Link href="/auth/register" className="btn !bg-white !text-[var(--color-navy)]">Register your organization <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}
