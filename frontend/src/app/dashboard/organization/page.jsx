'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { OrganizationAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { CaseCard } from '@/components/CaseCard';
import {
  Building2,
  ShieldCheck,
  ClipboardCheck,
  Bookmark,
  MapPin,
  Phone,
  Globe,
  Save,
  BriefcaseBusiness,
} from 'lucide-react';

export default function OrgDashboard() {
  const { user } = useAuth();
  const [cases, setCases] = useState([]);
  const [organization, setOrganization] = useState(null);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [savedCases, setSavedCases] = useState([]);
  const [savedLoading, setSavedLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({
    phone: '',
    description: '',
    website: '',
    city: '',
    address: '',
    registrationNumber: '',
    category: '',
  });

  useEffect(() => {
    OrganizationAPI.getProfile()
      .then((res) => {
        const profile = res?.organization || null;
        setOrganization(profile);
        if (profile) {
          setProfileForm({
            phone: profile.phone || '',
            description: profile.description || '',
            website: profile.website || '',
            city: profile.city || '',
            address: profile.address || '',
            registrationNumber: profile.registration_number || '',
            category: profile.category || '',
          });
        }
      })
      .catch(() => toast.error('Could not load organization profile'));
  }, []);

  useEffect(() => {
    setLoading(true);
    OrganizationAPI.getCases(category ? { category } : {})
      .then((res) => setCases(res?.cases || []))
      .catch(() => { toast.error('Could not load verified cases'); setCases([]); })
      .finally(() => setLoading(false));
  }, [category]);

  useEffect(() => {
    setSavedLoading(true);
    OrganizationAPI.getSavedCases()
      .then((res) => setSavedCases(res?.cases || []))
      .catch(() => { toast.error('Could not load saved cases'); setSavedCases([]); })
      .finally(() => setSavedLoading(false));
  }, []);

  const matchingCases = cases.filter((item) =>
    !organization?.category || item.category === organization.category
  );

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileSaving(true);
    try {
      const res = await OrganizationAPI.updateProfile(profileForm);
      setOrganization(res.organization);
      toast.success('Organization profile updated');
    } catch (error) {
      toast.error(error.message || 'Could not update organization profile');
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <main className="container-shell py-10">
      <section className="grid items-center gap-5 rounded-[32px] bg-[var(--color-navy)] p-7 text-white md:grid-cols-[1fr_auto]">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-[20px] bg-white/10"><Building2 className="h-7 w-7 text-[var(--color-orange)]" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[24px] font-black">{organization?.name || user?.name}</h1>
              <span className={`status ${organization?.is_verified ? 'status-green' : 'status-orange'}`}><ShieldCheck className="h-3.5 w-3.5" />{organization?.is_verified ? 'Verified organization' : 'Pending verification'}</span>
            </div>
            <p className="mt-1 text-[12px] text-[#c1cee1]">{organization?.category || 'General Welfare'} · {organization?.city || 'Location not set'}</p>
          </div>
        </div>
        <a href="#organization-profile" className="btn !border-white/20 !bg-white/10 !text-white">Edit organization profile</a>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-3" aria-label="Organization workspace summary">
        <article className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-6">
          <div className="flex items-center justify-between"><p className="text-[12px] font-black text-[#365985]">Active verified cases</p><ClipboardCheck className="h-5 w-5 text-[var(--color-blue)]" /></div>
          <p className="mt-4 text-[34px] font-black">{loading ? '—' : cases.length}</p>
        </article>
        <article className="rounded-[24px] border border-[var(--color-border)] bg-[#edf8f4] p-6">
          <div className="flex items-center justify-between"><p className="text-[12px] font-black text-[#365985]">Matching your category</p><BriefcaseBusiness className="h-5 w-5 text-[var(--color-success)]" /></div>
          <p className="mt-4 text-[34px] font-black">{loading ? '—' : matchingCases.length}</p>
        </article>
        <article className="rounded-[24px] border border-[var(--color-border)] bg-[#fff5ed] p-6">
          <div className="flex items-center justify-between"><p className="text-[12px] font-black text-[#365985]">Saved for coordination</p><Bookmark className="h-5 w-5 text-[var(--color-orange)]" /></div>
          <p className="mt-4 text-[34px] font-black">{savedLoading ? '—' : savedCases.length}</p>
        </article>
      </section>

      <section id="active-cases" className="mt-10 scroll-mt-6">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="eyebrow">Case coordination</p><h2 className="mt-2 text-[28px] font-black">Active verified cases</h2></div>
          <label className="text-[12px] font-bold text-[#365985]">
            <span className="mb-1 block">Filter by category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="field !min-h-11 !w-full sm:!w-[220px]">
              <option value="">All categories</option><option>Medical</option><option>Education</option><option>Emergency</option><option>Livelihood</option><option>Disability Aid</option><option>Family Support</option>
            </select>
          </label>
        </div>
        {loading ? <div className="grid gap-5 md:grid-cols-2">{[1,2,3,4].map((n) => <div key={n} className="h-[220px] animate-pulse rounded-[24px] bg-[var(--color-surface-muted)]" />)}</div>
          : cases.length === 0 ? <div className="rounded-[24px] border border-dashed border-[#abc0dc] bg-white p-12 text-center text-[13px] text-[#365985]">No verified cases match this category.</div>
          : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{cases.map((item) => <CaseCard key={item.id} item={item} href={`/dashboard/organization/cases/${item.id}`} />)}</div>}
      </section>

      <section id="saved-cases" className="mt-12 scroll-mt-6 border-t border-[var(--color-border)] pt-10">
        <div className="mb-5"><p className="eyebrow">Your shortlist</p><h2 className="mt-2 text-[28px] font-black">Saved cases</h2></div>
        {savedLoading ? <div className="h-32 animate-pulse rounded-[24px] bg-[var(--color-surface-muted)]" />
          : savedCases.length === 0 ? <div className="rounded-[24px] border border-dashed border-[#abc0dc] bg-white p-10 text-center"><Bookmark className="mx-auto h-7 w-7 text-[var(--color-blue)]" /><p className="mt-3 text-[13px] font-bold text-[#365985]">No cases saved yet. Open a verified case and save it for your response team.</p></div>
          : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{savedCases.map((item) => <CaseCard key={item.id} item={item} href={`/dashboard/organization/cases/${item.id}`} />)}</div>}
      </section>

      <section id="organization-profile" className="mt-12 scroll-mt-6 border-t border-[var(--color-border)] pt-10">
        <div className="mb-5"><p className="eyebrow">Public information</p><h2 className="mt-2 text-[28px] font-black">Organization profile</h2></div>
        <form onSubmit={saveProfile} className="grid gap-5 rounded-[24px] border border-[var(--color-border)] bg-white p-6 sm:p-8 lg:grid-cols-2">
          <label className="form-label">Phone<span className="mt-1 block"><Phone className="pointer-events-none absolute ml-4 mt-3.5 h-4 w-4 text-[#6680a3]" /><input value={profileForm.phone} onChange={(event) => setProfileForm((current) => ({ ...current, phone: event.target.value }))} className="field !pl-11" autoComplete="tel" /></span></label>
          <label className="form-label">City<input value={profileForm.city} onChange={(event) => setProfileForm((current) => ({ ...current, city: event.target.value }))} className="field mt-1" autoComplete="address-level2" /></label>
          <label className="form-label">Website<span className="mt-1 block"><Globe className="pointer-events-none absolute ml-4 mt-3.5 h-4 w-4 text-[#6680a3]" /><input value={profileForm.website} onChange={(event) => setProfileForm((current) => ({ ...current, website: event.target.value }))} className="field !pl-11" type="url" placeholder="https://" /></span></label>
          <label className="form-label">Primary category
            <select value={profileForm.category} onChange={(event) => setProfileForm((current) => ({ ...current, category: event.target.value }))} className="field mt-1">
              <option value="">Select category</option><option>Medical</option><option>Education</option><option>Emergency</option><option>Livelihood</option><option>Disability Aid</option><option>Family Support</option>
            </select>
          </label>
          <label className="form-label lg:col-span-2">Address<input value={profileForm.address} onChange={(event) => setProfileForm((current) => ({ ...current, address: event.target.value }))} className="field mt-1" autoComplete="street-address" /></label>
          <label className="form-label lg:col-span-2">Mission and capacity<textarea value={profileForm.description} onChange={(event) => setProfileForm((current) => ({ ...current, description: event.target.value }))} className="field mt-1 resize-y" rows={4} /></label>
          <label className="form-label lg:col-span-2">Registration number<input value={profileForm.registrationNumber} onChange={(event) => setProfileForm((current) => ({ ...current, registrationNumber: event.target.value }))} className="field mt-1" /></label>
          <div className="lg:col-span-2">
            <button type="submit" disabled={profileSaving} className="btn btn-primary"><Save className="h-4 w-4" /> {profileSaving ? 'Saving…' : 'Save profile'}</button>
          </div>
        </form>
      </section>
    </main>
  );
}
