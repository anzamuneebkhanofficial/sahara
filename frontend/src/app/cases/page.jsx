'use client';

import React, { useEffect, useState } from 'react';
import { PublicAPI } from '@/lib/api';
import { CaseCard } from '@/components/CaseCard';
import { Search, SlidersHorizontal, FileCheck } from 'lucide-react';

export default function CasesPage() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(false);
      try {
        const res = await PublicAPI.getCases({
          ...(category ? { category } : {}),
          ...(city ? { city } : {}),
        });
        let next = res?.cases || [];
        if (search.trim()) {
          const query = search.toLowerCase();
          next = next.filter((item) =>
            [item.title, item.story, item.city, item.category].some((value) =>
              value?.toLowerCase().includes(query)
            )
          );
        }
        setCases(next);
      } catch {
        setCases([]);
        setError(true);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [category, city, search, reload]);

  const categories = ['Medical', 'Livelihood', 'Emergency', 'Education', 'Disability Aid', 'Family Support'];

  return (
    <main>
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]">
        <div className="container-shell py-14">
          <p className="eyebrow">Public case directory</p>
          <h1 className="section-title max-w-[650px]">Find a case that needs action.</h1>
          <p className="max-w-[620px] text-[15px] leading-7 text-[#365985]">Browse reviewed reports and supporting evidence before coordinating with a registered organization.</p>
        </div>
      </section>

      <section className="container-shell py-8">
        <div className="card flex flex-col gap-3 p-4 md:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search cases</span>
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6680a3]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} className="field !pl-11" placeholder="Search title, story, or location…" autoComplete="off" />
          </label>
          <label className="md:w-[220px]">
            <span className="sr-only">Filter by city</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="field" placeholder="City…" autoComplete="off" />
          </label>
          <label className="md:w-[220px]">
            <span className="sr-only">Filter by category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="field">
              <option value="">All categories</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <p role="status" aria-live="polite" className="text-[13px] font-bold text-[#365985]">{loading ? 'Searching…' : `${cases.length} verified case${cases.length === 1 ? '' : 's'}`}</p>
          <button className="flex items-center gap-2 text-[13px] font-extrabold text-[var(--color-navy)]" onClick={() => { setSearch(''); setCity(''); setCategory(''); }}>
            <SlidersHorizontal className="h-4 w-4" /> Clear filters
          </button>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1,2,3,4,5,6].map((n) => <div key={n} className="h-[380px] animate-pulse rounded-[24px] bg-[var(--color-surface-muted)]" />)}
          </div>
        ) : error ? (
          <div className="mt-6 rounded-[24px] border border-[var(--color-border)] bg-white p-12 text-center">
            <h2 className="text-[18px] font-black">Cases could not be loaded</h2>
            <p className="mt-2 text-[13px] text-[#365985]">Check your connection and try again.</p>
            <button type="button" className="btn btn-primary mt-5" onClick={() => setReload((value) => value + 1)}>Try again</button>
          </div>
        ) : cases.length === 0 ? (
          <div className="mt-6 rounded-[24px] border border-dashed border-[#abc0dc] bg-white p-14 text-center">
            <FileCheck className="mx-auto h-8 w-8 text-[var(--color-blue)]" />
            <h2 className="mt-4 text-[18px] font-black">No matching cases</h2>
            <p className="mt-2 text-[13px] text-[#365985]">Change a filter or clear all filters to broaden the results.</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cases.map((item) => <CaseCard key={item.id} item={item} />)}
          </div>
        )}
      </section>
    </main>
  );
}
