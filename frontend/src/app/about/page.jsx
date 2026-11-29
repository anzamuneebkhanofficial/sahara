import Link from 'next/link';
import { Eye, ShieldCheck, HeartHandshake, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  const principles = [
    { icon: Eye, title: 'Evidence comes first', copy: 'Reports include a location and verifiable media or a source link.' },
    { icon: ShieldCheck, title: 'Review protects people', copy: 'Administrators check completeness and authenticity before publishing.' },
    { icon: HeartHandshake, title: 'Coordination stays human', copy: 'Registered organizations lead the response and act within their capacity.' },
  ];
  return (
    <main>
      <section className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]">
        <div className="container-shell grid items-center gap-10 py-16 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Our purpose</p>
            <h1 className="section-title">Make urgent needs visible, credible, and actionable.</h1>
            <p className="mt-5 max-w-[580px] text-[16px] leading-7 text-[#365985]">Sahara exists to turn scattered social reports into accountable, reviewable cases that help registered organizations respond responsibly.</p>
          </div>
          <div className="overflow-hidden rounded-[40px] bg-[var(--color-navy)]">
            <img src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1000&q=85" alt="Volunteers coordinating community support" width="1000" height="750" loading="lazy" decoding="async" className="h-[360px] w-full object-cover" />
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="container-shell">
          <p className="eyebrow">Our principles</p>
          <h2 className="section-title max-w-[620px]">Trust is part of the process, not a badge.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {principles.map((item, index) => (
              <article key={item.title} className="card p-7">
                <div className="flex items-center justify-between">
                  <item.icon className="h-7 w-7 text-[var(--color-blue)]" />
                  <span className="text-[12px] font-black text-[var(--color-blue)]">0{index + 1}</span>
                </div>
                <h3 className="mt-12 text-[20px] font-black">{item.title}</h3>
                <p className="mt-3 text-[13px] leading-6 text-[#365985]">{item.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-20">
        <div className="container-shell flex flex-col items-start justify-between gap-7 rounded-[40px] bg-[var(--color-navy)] px-8 py-10 text-white md:flex-row md:items-center md:px-12">
          <div>
            <p className="text-[12px] font-black text-[#a9c8ff]">Take part</p>
            <h2 className="mt-2 max-w-[620px] text-[32px] font-black leading-[1.05]">Join people and organizations already turning reports into response.</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/auth/register" className="btn btn-orange">Join Sahara <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/cases" className="btn !border-white/30 !bg-white/10 !text-white">Browse cases</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
