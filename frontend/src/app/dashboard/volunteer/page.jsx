'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { VolunteerAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Plus, FileText, Clock, CheckCircle2, AlertCircle, Trash2, Pencil, MapPin, Image as ImageIcon } from 'lucide-react';

export default function VolunteerDashboard() {
  const { user } = useAuth();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await VolunteerAPI.getMyCases();
      setCases(res?.cases || []);
    } catch {
      toast.error('Could not load your submitted cases');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    if (!confirm('Delete this case and its uploaded media?')) return;
    try {
      await VolunteerAPI.deleteCase(id);
      setCases((items) => items.filter((item) => item.id !== id));
      toast.success('Case deleted');
    } catch (error) {
      toast.error(error.message || 'Could not delete case');
    }
  };

  const status = (value) => {
    if (value === 'PUBLISHED') return <span className="status status-green"><CheckCircle2 className="h-3.5 w-3.5" /> Published</span>;
    if (value === 'NEEDS_MORE_INFO') return <span className="status status-red"><AlertCircle className="h-3.5 w-3.5" /> Needs information</span>;
    return <span className="status status-orange"><Clock className="h-3.5 w-3.5" /> Under review</span>;
  };

  return (
    <main className="container-shell py-10">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Volunteer desk</p>
          <h1 className="mt-2 text-[36px] font-black leading-tight">Good to see you, {user?.name?.split(' ')[0] || 'Volunteer'}.</h1>
          <p className="mt-2 text-[13px] text-[#365985]">Track reports and respond to administrator requests.</p>
        </div>
        <Link href="/dashboard/volunteer/new-case" className="btn btn-primary"><Plus className="h-4 w-4" /> Report a case</Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ['Submitted', cases.length, 'bg-[var(--color-surface-muted)]'],
          ['Published', cases.filter((item) => item.status === 'PUBLISHED').length, 'bg-[#edf8f4]'],
          ['Under review', cases.filter((item) => item.status === 'PENDING_REVIEW').length, 'bg-[#fff5ed]'],
        ].map(([label, value, style]) => (
          <div key={label} className={`rounded-[24px] border border-[var(--color-border)] p-6 ${style}`}>
            <p className="text-[12px] font-black text-[#365985]">{label}</p>
            <p className="mt-3 text-[34px] font-black leading-none">{value}</p>
          </div>
        ))}
      </div>

      <section id="my-cases" className="mt-10 scroll-mt-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-[20px] font-black">My cases</h2><span className="text-[12px] font-bold text-[#365985]">{cases.length} total</span></div>
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[1,2,3].map((n) => <div key={n} className="h-[420px] animate-pulse rounded-[24px] bg-[var(--color-surface-muted)]" />)}</div>
        ) : cases.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-[#abc0dc] bg-white p-12 text-center"><FileText className="mx-auto h-8 w-8 text-[var(--color-blue)]" /><h3 className="mt-4 text-[18px] font-black">No cases submitted</h3><p className="mt-2 text-[13px] text-[#365985]">Report your first verified need with photos or a source link.</p><Link href="/dashboard/volunteer/new-case" className="btn btn-primary mt-5">Report your first case</Link></div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {cases.map((item) => (
              <article key={item.id} className="volunteer-case-card">
                <Link href={`/dashboard/volunteer/cases/${item.id}`} className="volunteer-case-cover" aria-label={`View case: ${item.title}`}>
                  {item.primary_media_url ? (
                    /\.(mp4|mov|webm|m4v|ogg)(\?.*)?$/i.test(item.primary_media_url)
                      ? <video src={item.primary_media_url} muted playsInline preload="metadata" width="640" height="420" aria-hidden="true" />
                      : <img src={item.primary_media_url} alt="" width="640" height="420" loading="lazy" decoding="async" />
                  ) : <span className="volunteer-case-no-media"><ImageIcon aria-hidden="true" /> Case evidence</span>}
                  <span className="volunteer-case-status">{status(item.status)}</span>
                </Link>
                <div className="volunteer-case-body">
                  <div className="volunteer-case-meta"><span>{item.category}</span><span aria-hidden="true">·</span><span className="volunteer-case-city"><MapPin aria-hidden="true" />{item.city}</span></div>
                  <h3 className="volunteer-case-title"><Link href={`/dashboard/volunteer/cases/${item.id}`}>{item.title}</Link></h3>
                  <p className="volunteer-case-story">{item.story || 'No case background has been provided.'}</p>
                  {item.admin_feedback && <p className="volunteer-case-feedback"><strong>Administrator note:</strong> {item.admin_feedback}</p>}
                  <div className="volunteer-case-actions">
                    <Link href={`/dashboard/volunteer/cases/${item.id}`} className="btn btn-primary !min-h-[42px] !px-4 !text-[12px]">View case</Link>
                    <Link href={`/dashboard/volunteer/edit/${item.id}`} className="btn btn-outline !min-h-[42px] !px-3 !text-[12px]" aria-label={`Edit ${item.title}`}><Pencil className="h-4 w-4" /> Edit</Link>
                    <button onClick={() => remove(item.id)} className="volunteer-case-delete" aria-label={`Delete ${item.title}`}><Trash2 aria-hidden="true" /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
