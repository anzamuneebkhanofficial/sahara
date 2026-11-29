'use client';

import React, { useEffect, useMemo, useState, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { PublicAPI, VolunteerAPI, OrganizationAPI } from '@/lib/api';
import { CaseMediaCarousel } from '@/components/CaseMediaCarousel';
import {
  MapPin,
  UserRound,
  ArrowLeft,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Share2,
  Link as LinkIcon,
  CalendarDays,
  HeartHandshake,
  Bookmark,
} from 'lucide-react';
import { toast } from 'sonner';

export function CaseDetailContent({ dashboardBase = null }) {
  const { id } = useParams();
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCase() {
      try {
        const res = dashboardBase === '/dashboard/volunteer'
          ? await VolunteerAPI.getMyCase(id)
          : await PublicAPI.getCaseById(id);
        if (active && res?.case) setCaseData(res.case);
      } catch {
        if (active) toast.error('Could not load this case');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) loadCase();
    return () => { active = false; };
  }, [dashboardBase, id]);

  useEffect(() => {
    if (dashboardBase !== '/dashboard/organization' || !id) return;
    OrganizationAPI.getSavedStatus(id)
      .then((res) => setSaved(Boolean(res?.saved)))
      .catch(() => setSaved(false));
  }, [dashboardBase, id]);

  const toggleSaved = async () => {
    setSaving(true);
    try {
      const res = await OrganizationAPI.setSavedStatus(id, !saved);
      setSaved(Boolean(res.saved));
      toast.success(res.saved ? 'Case saved for coordination' : 'Case removed from saved cases');
    } catch (error) {
      toast.error(error.message || 'Could not update saved case');
    } finally {
      setSaving(false);
    }
  };

  const mediaItems = useMemo(() => {
    if (!caseData) return [];
    const items = [];
    if (caseData.primary_media_url) {
      items.push({
        id: 'primary',
        url: caseData.primary_media_url,
        type: caseData.primary_media_type || '',
      });
    }
    (caseData.media || []).forEach((item) => {
      if (item.url && !items.some((existing) => existing.url === item.url)) {
        items.push({ id: item.id, url: item.url, type: item.resource_type });
      }
    });
    return items;
  }, [caseData]);

  const socialUrls = caseData?.source_video_url
    ? caseData.source_video_url.split('\n').map((url) => url.trim()).filter(Boolean)
    : [];
  const returnHref = dashboardBase
    ? `${dashboardBase}${dashboardBase.includes('organization') ? '#active-cases' : '#my-cases'}`
    : '/cases';
  const isVerified = ['VERIFIED', 'PUBLISHED'].includes(caseData?.status);
  const reviewLabel = caseData?.status === 'PENDING_REVIEW'
    ? 'Under review'
    : caseData?.status === 'NEEDS_MORE_INFO'
      ? 'More information requested'
      : caseData?.status === 'REJECTED'
        ? 'Not approved'
        : isVerified
          ? 'Verified for directory'
          : caseData?.status || 'Status unavailable';

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Case link copied');
    } catch {
      toast.error('Could not copy the case link');
    }
  };

  if (loading) {
    return (
      <div className="container-shell space-y-5 py-12" aria-label="Loading case details">
        <p role="status" aria-live="polite" className="sr-only">Loading case details…</p>
        <div className="h-6 w-40 animate-pulse rounded bg-[#e6edf7]" />
        <div className="h-[420px] animate-pulse rounded-[24px] bg-[#e6edf7]" />
        <div className="h-36 animate-pulse rounded-[24px] bg-[#e6edf7]" />
      </div>
    );
  }

  if (!caseData) {
    return (
      <main className="container-shell py-20 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-[var(--color-orange)]" />
        <h1 className="mt-4 text-2xl font-black">Case not found</h1>
        <p className="mx-auto mt-2 max-w-md text-[13px] text-[#365985]">This case may have been removed or is no longer available.</p>
        <Link href={returnHref} className="btn btn-primary mt-6"><ArrowLeft className="h-4 w-4" /> {dashboardBase ? 'Return to dashboard' : 'Return to cases'}</Link>
      </main>
    );
  }

  return (
    <main className="container-shell py-8 sm:py-10">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <Link href={returnHref} className="inline-flex min-h-11 items-center gap-2 rounded-[14px] px-2 text-[13px] font-extrabold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]">
          <ArrowLeft className="h-4 w-4" /> {dashboardBase === '/dashboard/organization' ? 'Back to organization workspace' : dashboardBase ? 'Back to my cases' : 'All cases'}
        </Link>
        <button type="button" onClick={handleShare} className="btn btn-outline !min-h-11 !px-4 !text-[13px]">
          <Share2 className="h-4 w-4" /> Share case
        </button>
      </div>

      <header className="mb-8 max-w-[920px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="status status-blue">{caseData.category}</span>
          <span className={`status ${isVerified ? 'status-green' : 'status-orange'}`}><ShieldCheck className="h-3.5 w-3.5" /> {isVerified ? 'Verified case' : reviewLabel}</span>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#365985]">
            <MapPin className="h-4 w-4 text-[var(--color-orange)]" />
            {[caseData.area, caseData.city].filter(Boolean).join(', ')}
          </span>
        </div>
        <h1 className="case-detail-copy mt-4 text-[clamp(30px,5vw,48px)] font-black leading-[1.05] tracking-[-.04em]">{caseData.title}</h1>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <section aria-label="Case photos and videos">
            <CaseMediaCarousel media={mediaItems} title={caseData.title} />
          </section>

          <article className="rounded-[24px] border border-[var(--color-border)] bg-white p-6 shadow-[var(--shadow-2)] sm:p-8">
            <h2 className="text-[20px] font-black">Case background</h2>
            <p className="case-detail-copy mt-4 whitespace-pre-line text-[15px] leading-7 text-[#365985]">{caseData.story}</p>
          </article>

          {socialUrls.length > 0 && (
            <section className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-6 sm:p-7" aria-labelledby="source-links-title">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-white text-[var(--color-blue)]"><LinkIcon className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <h2 id="source-links-title" className="text-[16px] font-black">Original source links</h2>
                  <p className="mt-1 text-[12px] text-[#365985]">Reference posts included with this report.</p>
                </div>
              </div>
              <ul className="mt-5 space-y-2">
                {socialUrls.map((url, index) => (
                  <li key={`${url}-${index}`}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 min-w-0 items-center gap-2 rounded-[14px] border border-[var(--color-border)] bg-white px-3 text-[12px] font-bold text-[var(--color-blue)] hover:border-[var(--color-blue)]">
                      <ExternalLink className="h-4 w-4 shrink-0" />
                      <span className="truncate">{url}</span>
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="rounded-[24px] border border-[var(--color-border)] bg-white p-6 shadow-[var(--shadow-2)]">
            <h2 className="text-[17px] font-black">Case details</h2>
            <dl className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-blue)]" />
                <div><dt className="text-[11px] font-bold text-[#5b7393]">Location</dt><dd className="mt-0.5 text-[13px] font-extrabold">{[caseData.area, caseData.city].filter(Boolean).join(', ') || 'Not specified'}</dd></div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-blue)]" />
                <div><dt className="text-[11px] font-bold text-[#5b7393]">Reported</dt>                <dd className="mt-0.5 text-[13px] font-extrabold">{caseData.created_at ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(caseData.created_at)) : 'Date not available'}</dd></div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
                <div><dt className="text-[11px] font-bold text-[#5b7393]">Review status</dt><dd className="mt-0.5 text-[13px] font-extrabold">{reviewLabel}</dd></div>
              </div>
            </dl>
            <div className="mt-6 border-t border-[var(--color-border)] pt-5">
              <p className="text-[11px] font-bold text-[#5b7393]">Reported by</p>
              <div className="mt-2 flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-[var(--color-surface-muted)] text-[var(--color-blue)]"><UserRound className="h-5 w-5" /></span>
                <div className="min-w-0">
                  {dashboardBase ? (
                    <span className="block truncate text-[13px] font-black">{caseData.volunteer_name || 'Verified volunteer'}</span>
                  ) : (
                    <Link href={`/volunteers/${caseData.volunteer_id}`} className="block truncate text-[13px] font-black hover:text-[var(--color-blue)]">{caseData.volunteer_name || 'Verified volunteer'}</Link>
                  )}
                  <span className="text-[11px] text-[#5b7393]">Registered Sahara volunteer</span>
                </div>
              </div>
            </div>
            {dashboardBase ? (
              dashboardBase === '/dashboard/organization' ? (
                <button type="button" onClick={toggleSaved} disabled={saving} className={`btn mt-6 w-full !text-[13px] ${saved ? 'btn-outline' : 'btn-primary'}`}>
                  <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} /> {saving ? 'Saving…' : saved ? 'Saved for coordination' : 'Save for coordination'}
                </button>
              ) : (
                <Link href={returnHref} className="btn btn-outline mt-6 w-full !text-[13px]"><ArrowLeft className="h-4 w-4" /> Return to cases</Link>
              )
            ) : (
              <Link href="/organizations" className="btn btn-primary mt-6 w-full !text-[13px]">
                <HeartHandshake className="h-4 w-4" /> Find an organization
              </Link>
            )}
          </section>
          <p className="px-2 text-[11px] leading-5 text-[#5b7393]">Please use the listed evidence and contact registered organizations through their official channels. Do not share private beneficiary information publicly.</p>
        </aside>
      </div>
    </main>
  );
}

export default function CaseDetailPage() {
  return (
    <Suspense fallback={<div className="container-shell py-16 text-center text-sm text-[#365985]">Loading case record…</div>}>
      <CaseDetailContent />
    </Suspense>
  );
}
