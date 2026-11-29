import Link from 'next/link';
import { Heart, ArrowUpRight } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[var(--color-navy)] text-white">
      <div className="container-shell grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-[16px] bg-white">
              <Heart className="h-5 w-5 fill-[var(--color-orange)] text-[var(--color-orange)]" />
            </span>
            <span className="text-[21px] font-black">Sahara</span>
          </div>
          <p className="mt-5 max-w-sm text-[13px] leading-6 text-[#b9c8df]">A verified bridge between people who need help and organizations equipped to respond.</p>
        </div>
        <div>
          <p className="text-[12px] font-black text-white">Explore</p>
          <div className="mt-4 flex flex-col gap-3 text-[13px] text-[#cbd6e7]">
            <Link href="/cases" className="hover:text-white">Verified cases</Link>
            <Link href="/organizations" className="hover:text-white">Organizations</Link>
            <Link href="/about" className="hover:text-white">How it works</Link>
          </div>
        </div>
        <div>
          <p className="text-[12px] font-black text-white">Get involved</p>
          <div className="mt-4 flex flex-col gap-3 text-[13px] text-[#cbd6e7]">
            <Link href="/auth/register" className="hover:text-white">Join Sahara</Link>
            <Link href="/dashboard/volunteer/new-case" className="inline-flex items-center gap-1 hover:text-white">Report a case <ArrowUpRight className="h-3.5 w-3.5" /></Link>
            <Link href="/auth/admin/login" className="hover:text-white">Administrator access</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-shell flex min-h-[62px] items-center justify-between text-[12px] text-[#9fb0c8]">
          <span>© 2026 Sahara</span>
          <span>Transparent aid coordination</span>
        </div>
      </div>
    </footer>
  );
}
