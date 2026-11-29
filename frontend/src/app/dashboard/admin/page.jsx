'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AdminAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ShieldCheck, RefreshCw, Users, FileText, Clock, AlertTriangle, Building2, Eye, BadgeCheck } from 'lucide-react';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [cases, setCases] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [caseNotes, setCaseNotes] = useState({});
  const [reportNotes, setReportNotes] = useState({});
  const [caseDetails, setCaseDetails] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [statsRes, casesRes, volunteersRes, organizationsRes, reportsRes, auditRes] = await Promise.all([
        AdminAPI.getStats(),
        AdminAPI.getCases({ status: 'PENDING_REVIEW', limit: 50 }),
        AdminAPI.getVolunteers(),
        AdminAPI.getOrganizations({ limit: 50 }),
        AdminAPI.getReports(),
        AdminAPI.getAuditLogs(),
      ]);
      setStats(statsRes.stats);
      setCases(casesRes.data || []);
      setVolunteers(volunteersRes.data || []);
      setOrganizations(organizationsRes.data || []);
      setReports(reportsRes.data || []);
      setAuditLogs(auditRes.data || []);
    } catch (error) {
      toast.error(error.message || 'Could not load governance data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const setCaseStatus = async (item, status) => {
    const feedback = caseNotes[item.id]?.trim() || '';
    if (status === 'NEEDS_MORE_INFO' && !feedback) {
      toast.error('Add a note explaining what information is needed.');
      return;
    }
    setBusyId(item.id);
    try {
      await AdminAPI.updateCaseStatus(item.id, { status, feedback });
      toast.success(status === 'PUBLISHED' ? 'Case approved and published' : 'Case review updated');
      await load();
    } catch (error) {
      toast.error(error.message || 'Could not update case review');
    } finally {
      setBusyId(null);
    }
  };

  const setOrganizationStatus = async (organization, status, isVerified) => {
    setBusyId(organization.id);
    try {
      await AdminAPI.updateOrganizationStatus(organization.id, { status, isVerified });
      toast.success(status === 'ACTIVE' ? 'Organization approved' : `Organization ${status.toLowerCase()}`);
      await load();
    } catch (error) {
      toast.error(error.message || 'Could not update organization');
    } finally {
      setBusyId(null);
    }
  };

  const setVolunteerVerification = async (volunteer, isVerified) => {
    setBusyId(volunteer.id);
    try {
      await AdminAPI.updateVolunteerVerification(volunteer.id, isVerified);
      toast.success(isVerified ? 'Volunteer verified' : 'Volunteer verification revoked');
      await load();
    } catch (error) {
      toast.error(error.message || 'Could not update volunteer verification');
    } finally {
      setBusyId(null);
    }
  };

  const resolveReport = async (report) => {
    setBusyId(report.id);
    try {
      await AdminAPI.resolveReport(report.id, reportNotes[report.id] || '');
      toast.success('Report resolved');
      await load();
    } catch (error) {
      toast.error(error.message || 'Could not resolve report');
    } finally {
      setBusyId(null);
    }
  };

  const toggleCaseDetails = async (id) => {
    if (caseDetails[id]) {
      setCaseDetails((current) => ({ ...current, [id]: null }));
      return;
    }
    setBusyId(id);
    try {
      const [caseRes, privateRes] = await Promise.all([
        AdminAPI.getCaseById(id),
        AdminAPI.getPrivateCaseData(id),
      ]);
      setCaseDetails((current) => ({
        ...current,
        [id]: { caseData: caseRes.case, privateData: privateRes.privateData, documents: privateRes.documents || [] },
      }));
    } catch (error) {
      toast.error(error.message || 'Could not load case details');
    } finally {
      setBusyId(null);
    }
  };

  const metrics = [
    { label: 'Volunteers', value: stats?.totalVolunteers, icon: Users },
    { label: 'Verified volunteers', value: stats?.verifiedVolunteers, icon: BadgeCheck },
    { label: 'Organizations', value: stats?.totalOrganizations, icon: Building2 },
    { label: 'Submitted cases', value: stats?.totalCases, icon: FileText },
    { label: 'Awaiting case review', value: stats?.pendingCases, icon: Clock },
    { label: 'Organizations awaiting review', value: stats?.pendingOrganizations, icon: Building2 },
    { label: 'Open reports', value: stats?.pendingReports, icon: AlertTriangle },
  ];

  return (
    <main className="container-shell space-y-8 py-10">
      <section className="flex flex-col justify-between gap-6 rounded-[32px] bg-[var(--color-navy)] p-8 text-white sm:flex-row sm:items-center">
        <div>
          <span className="status !bg-white/10 !text-[#b9d2ff]"><ShieldCheck className="h-3.5 w-3.5" /> Platform governance</span>
          <h1 className="mt-4 text-[34px] font-black">Administrative console</h1>
          <p className="mt-2 text-[13px] text-[#c1cee1]">Signed in as {user?.name || 'Administrator'}.</p>
        </div>
        <button onClick={load} disabled={loading} className="btn !border-white/20 !bg-white/10 !text-white">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh dashboard
        </button>
      </section>

      <section aria-label="Platform totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((item) => (
          <div key={item.label} className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-black text-[#365985]">{item.label}</p>
              <item.icon className="h-5 w-5 text-[var(--color-blue)]" aria-hidden="true" />
            </div>
            <p className="mt-5 text-[34px] font-black">{loading && stats === null ? '—' : item.value ?? 0}</p>
          </div>
        ))}
      </section>

      <section id="case-review" className="scroll-mt-6 rounded-[24px] border border-[var(--color-border)] bg-white p-6 sm:p-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="eyebrow">Verification</p><h2 className="mt-2 text-[22px] font-black">Case review queue</h2></div>
          <span className="text-[12px] font-bold text-[#365985]">{cases.length} pending</span>
        </div>
        {!loading && cases.length === 0 ? <p className="rounded-[16px] bg-[var(--color-surface-muted)] p-5 text-[13px] text-[#365985]">No cases are waiting for review.</p> : (
          <div className="space-y-4">
            {cases.map((item) => (
              <article key={item.id} className="rounded-[18px] border border-[var(--color-border)] p-5">
                <div className="flex flex-col gap-4 sm:flex-row">
                  {item.primary_media_url && (item.primary_media_type === 'video'
                    ? <video src={item.primary_media_url} controls preload="metadata" className="max-h-48 w-full rounded-[14px] bg-black object-contain sm:w-56" />
                    : <img src={item.primary_media_url} alt="" className="h-40 w-full rounded-[14px] object-cover sm:w-56" />)}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[17px] font-black">{item.title}</h3>
                      <span className="status status-orange">{item.status?.replaceAll('_', ' ')}</span>
                    </div>
                    <p className="mt-1 text-[12px] font-semibold text-[#365985]">{item.category} · {[item.area, item.city].filter(Boolean).join(', ')}</p>
                    <p className="mt-3 whitespace-pre-line text-[13px] leading-6 text-[#365985]">{item.story}</p>
                    <p className="mt-2 text-[12px] text-[#365985]">Submitted by {item.volunteer_name || 'Volunteer'} ({item.volunteer_email})</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-outline !min-h-10 !px-3 !text-[12px]" onClick={() => toggleCaseDetails(item.id)} disabled={busyId === item.id}>
                    <Eye className="h-4 w-4" /> {caseDetails[item.id] ? 'Hide verification details' : 'View verification details'}
                  </button>
                </div>
                {caseDetails[item.id] && (
                  <div className="mt-4 grid gap-2 rounded-[14px] bg-[var(--color-surface-muted)] p-4 text-[12px] text-[#365985] sm:grid-cols-2">
                    <p><strong>Beneficiary:</strong> {caseDetails[item.id].privateData?.beneficiary_name || 'Not provided'}</p>
                    <p><strong>Contact:</strong> {caseDetails[item.id].privateData?.beneficiary_phone || 'Not provided'}</p>
                    <p><strong>Full address:</strong> {caseDetails[item.id].caseData?.full_address || 'Not provided'}</p>
                    <p><strong>Internal notes:</strong> {caseDetails[item.id].privateData?.internal_notes || 'None'}</p>
                  </div>
                )}
                <label className="mt-4 block text-[12px] font-bold text-[#365985]" htmlFor={`case-note-${item.id}`}>Review note</label>
                <textarea id={`case-note-${item.id}`} rows={2} value={caseNotes[item.id] || ''} onChange={(event) => setCaseNotes((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Explain what needs to change, if requesting more information." className="field mt-1 resize-y" />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setCaseStatus(item, 'PUBLISHED')} disabled={busyId === item.id} className="btn btn-primary !min-h-10 !px-4 !text-[12px]">Approve and publish</button>
                  <button type="button" onClick={() => setCaseStatus(item, 'NEEDS_MORE_INFO')} disabled={busyId === item.id} className="btn btn-outline !min-h-10 !px-4 !text-[12px]">Request more information</button>
                  <button type="button" onClick={() => setCaseStatus(item, 'REJECTED')} disabled={busyId === item.id} className="btn btn-outline !min-h-10 !px-4 !text-[12px]">Reject case</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="volunteers" className="scroll-mt-6 rounded-[24px] border border-[var(--color-border)] bg-white p-6 sm:p-8">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div><p className="eyebrow">Volunteer access</p><h2 className="mt-2 text-[22px] font-black">Volunteer verification</h2></div>
          <span className="text-[12px] font-bold text-[#365985]">{volunteers.length} active accounts</span>
        </div>
        {!loading && volunteers.length === 0 ? <p className="rounded-[16px] bg-[var(--color-surface-muted)] p-5 text-[13px] text-[#365985]">No active volunteers have registered.</p> : (
          <div className="space-y-3">
            {volunteers.map((volunteer) => (
              <article key={volunteer.id} className="flex flex-col justify-between gap-4 rounded-[16px] border border-[var(--color-border)] p-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-black">{volunteer.name}</h3>
                  <p className="mt-1 text-[12px] text-[#365985]">{volunteer.email} · {volunteer.city || 'Location not set'} · {volunteer.cases_count} cases</p>
                  <span className={`status mt-2 ${volunteer.is_verified ? 'status-green' : 'status-orange'}`}>{volunteer.is_verified ? 'VERIFIED' : 'PENDING VERIFICATION'}</span>
                </div>
                {volunteer.is_verified
                  ? <button type="button" onClick={() => setVolunteerVerification(volunteer, false)} disabled={busyId === volunteer.id} className="btn btn-outline !min-h-10 !px-3 !text-[12px]">Revoke verification</button>
                  : <button type="button" onClick={() => setVolunteerVerification(volunteer, true)} disabled={busyId === volunteer.id} className="btn btn-primary !min-h-10 !px-3 !text-[12px]">Verify volunteer</button>}
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="organizations" className="scroll-mt-6 rounded-[24px] border border-[var(--color-border)] bg-white p-6 sm:p-8">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div><p className="eyebrow">Partner access</p><h2 className="mt-2 text-[22px] font-black">Organization accounts</h2></div>
          <span className="text-[12px] font-bold text-[#365985]">{organizations.length} accounts</span>
        </div>
        {!loading && organizations.length === 0 ? <p className="rounded-[16px] bg-[var(--color-surface-muted)] p-5 text-[13px] text-[#365985]">No organizations have registered.</p> : (
          <div className="space-y-3">
            {organizations.map((organization) => (
              <article key={organization.id} className="flex flex-col justify-between gap-4 rounded-[16px] border border-[var(--color-border)] p-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-black">{organization.name}</h3>
                  <p className="mt-1 text-[12px] text-[#365985]">{organization.email} · {organization.category || 'General'} · {organization.city || 'Location not set'}</p>
                  <span className={`status mt-2 ${organization.account_status === 'ACTIVE' ? 'status-green' : organization.account_status === 'SUSPENDED' ? 'status-red' : 'status-orange'}`}>{organization.account_status}{organization.is_verified ? ' · VERIFIED' : ''}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {organization.account_status !== 'ACTIVE' && <button type="button" onClick={() => setOrganizationStatus(organization, 'ACTIVE', true)} disabled={busyId === organization.id} className="btn btn-primary !min-h-10 !px-3 !text-[12px]">Approve and verify</button>}
                  {organization.account_status === 'ACTIVE' && !organization.is_verified && <button type="button" onClick={() => setOrganizationStatus(organization, 'ACTIVE', true)} disabled={busyId === organization.id} className="btn btn-outline !min-h-10 !px-3 !text-[12px]">Mark verified</button>}
                  {organization.account_status === 'ACTIVE' && organization.is_verified && <button type="button" onClick={() => setOrganizationStatus(organization, 'ACTIVE', false)} disabled={busyId === organization.id} className="btn btn-outline !min-h-10 !px-3 !text-[12px]">Revoke verification</button>}
                  {organization.account_status !== 'SUSPENDED' && <button type="button" onClick={() => setOrganizationStatus(organization, 'SUSPENDED', false)} disabled={busyId === organization.id} className="btn btn-outline !min-h-10 !px-3 !text-[12px]">Suspend</button>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="reports" className="scroll-mt-6 rounded-[24px] border border-[var(--color-border)] bg-white p-6 sm:p-8">
        <div className="mb-5"><p className="eyebrow">Safety queue</p><h2 className="mt-2 text-[22px] font-black">Case reports</h2></div>
        {!loading && reports.length === 0 ? <p className="rounded-[16px] bg-[var(--color-surface-muted)] p-5 text-[13px] text-[#365985]">No reports have been filed.</p> : (
          <div className="space-y-3">
            {reports.map((report) => (
              <article key={report.id} className="rounded-[16px] border border-[var(--color-border)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-black">{report.case_title || 'Case report'} · {report.category?.replaceAll('_', ' ')}</h3>
                  <span className={`status ${report.status === 'PENDING' ? 'status-orange' : 'status-green'}`}>{report.status}</span>
                </div>
                <p className="mt-2 text-[13px] leading-6 text-[#365985]">{report.description}</p>
                {report.status === 'PENDING' && <>
                  <label className="sr-only" htmlFor={`report-note-${report.id}`}>Resolution note</label>
                  <input id={`report-note-${report.id}`} value={reportNotes[report.id] || ''} onChange={(event) => setReportNotes((current) => ({ ...current, [report.id]: event.target.value }))} placeholder="Resolution note (optional)" className="field mt-3" />
                  <button type="button" onClick={() => resolveReport(report)} disabled={busyId === report.id} className="btn btn-outline mt-3 !min-h-10 !px-4 !text-[12px]">Mark resolved</button>
                </>}
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="audit-logs" className="scroll-mt-6 rounded-[24px] border border-[var(--color-border)] bg-white p-6 sm:p-8">
        <div className="mb-5"><p className="eyebrow">Accountability</p><h2 className="mt-2 text-[22px] font-black">Recent activity</h2></div>
        {!loading && auditLogs.length === 0 ? <p className="rounded-[16px] bg-[var(--color-surface-muted)] p-5 text-[13px] text-[#365985]">No platform activity is recorded yet.</p> : (
          <ul className="divide-y divide-[var(--color-border)]">
            {auditLogs.map((entry) => <li key={entry.id} className="grid gap-1 py-3 text-[12px] sm:grid-cols-[1fr_auto]"><span><strong>{entry.action?.replaceAll('_', ' ')}</strong> · {entry.performed_by || 'System'} ({entry.performed_by_role || 'Unknown'})</span><time dateTime={entry.created_at}>{entry.created_at ? new Date(entry.created_at).toLocaleString() : ''}</time></li>)}
          </ul>
        )}
      </section>
    </main>
  );
}
