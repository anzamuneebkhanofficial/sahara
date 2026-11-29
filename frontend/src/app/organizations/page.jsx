'use client';

import React, { useEffect, useState } from 'react';
import { PublicAPI } from '@/lib/api';
import { Search, Building2, MapPin, ShieldCheck, ExternalLink } from 'lucide-react';

export default function OrganizationsPage() {
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError('');
    PublicAPI.getOrganizations()
      .then((res) => setOrganizations(res?.organizations || []))
      .catch((requestError) => { setOrganizations([]); setError(requestError.message || 'Could not load verified organizations.'); })
      .finally(() => setLoading(false));
  }, [reload]);

  const query = search.toLowerCase();
  const filtered = organizations.filter((item) =>
    [item.name, item.category, item.city, item.description].some((value) => value?.toLowerCase().includes(query))
  );

  return (
    <main>
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]">
        <div className="container-shell py-14">
          <p className="eyebrow">Verified network</p>
          <h1 className="section-title max-w-[650px]">Organizations equipped to respond.</h1>
          <p className="max-w-[620px] text-[15px] leading-7 text-[#365985]">Discover welfare organizations and humanitarian agencies approved by our administrators.</p>
        </div>
      </section>
      <section className="container-shell py-10">
        <label className="relative block max-w-[520px]">
          <span className="sr-only">Search organizations</span>
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6680a3]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className="field !pl-11" placeholder="Search name, city, or focus…" autoComplete="off" />
        </label>

        {loading ? (
          <div className="mt-6 grid gap-5 md:grid-cols-3">{[1,2,3].map((n) => <div key={n} className="h-[280px] animate-pulse rounded-[24px] bg-[var(--color-surface-muted)]" />)}</div>
        ) : error ? (
          <div className="mt-6 rounded-[24px] border border-[var(--color-border)] bg-white p-14 text-center">
            <h2 className="text-[18px] font-black">Organizations could not be loaded</h2>
            <p className="mt-2 text-[13px] text-[#365985]">{error}</p>
            <button type="button" className="btn btn-primary mt-5" onClick={() => setReload((value) => value + 1)}>Try again</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-[24px] border border-dashed border-[#abc0dc] bg-white p-14 text-center">
            <Building2 className="mx-auto h-8 w-8 text-[var(--color-blue)]" />
            <h2 className="mt-4 text-[18px] font-black">{organizations.length === 0 ? 'No verified organizations yet' : 'No organizations found'}</h2>
            <p className="mt-2 text-[13px] text-[#365985]">{organizations.length === 0 ? 'Registered organizations appear here after an administrator approves and verifies them.' : 'Try a broader search.'}</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((org) => (
              <article key={org.id} className="card flex min-h-[290px] flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-[16px] bg-[var(--color-surface-muted)]"><Building2 className="h-6 w-6 text-[var(--color-blue)]" /></span>
                    <span className="status status-green"><ShieldCheck className="h-3.5 w-3.5" /> Verified</span>
                  </div>
                  <h2 className="mt-5 text-[19px] font-black">{org.name}</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] font-bold text-[#365985]">
                    <span>{org.category}</span><span>•</span><span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{org.city}</span>
                  </div>
                  <p className="mt-4 line-clamp-3 text-[13px] leading-6 text-[#365985]">{org.description || 'Humanitarian and welfare support organization.'}</p>
                </div>
                {org.website && <a href={org.website} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-10 items-center gap-2 border-t border-[var(--color-border)] pt-4 text-[12px] font-bold text-[var(--color-blue)]">
                  Visit organization website <ExternalLink className="h-3.5 w-3.5" />
                </a>}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
