'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { AuthAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ArrowLeft, Building2, Heart, User } from 'lucide-react';

export default function RegisterPage() {
  const [role, setRole] = useState('VOLUNTEER');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const onSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const res = role === 'VOLUNTEER'
        ? await AuthAPI.registerVolunteer(data)
        : await AuthAPI.registerOrganization(data);
      if (role === 'VOLUNTEER') {
        login(res.user, res.accessToken, res.refreshToken);
        toast.success('Volunteer account created');
        router.push('/dashboard/volunteer');
      } else {
        toast.success(res.message || 'Organization submitted for verification');
        router.push('/auth/login');
      }
    } catch (error) {
      toast.error(error.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--color-surface-muted)] px-4 py-10">
      <div className="mx-auto w-full max-w-[760px]">
        <Link href="/" className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--color-text-secondary)]"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
        <div className="card mt-6 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[16px] bg-[var(--color-navy)]"><Heart className="h-5 w-5 fill-[var(--color-orange)] text-[var(--color-orange)]" /></span>
            <h1 className="text-[22px] font-black">Create an account</h1>
          </div>
          <div className="mt-7 grid grid-cols-2 rounded-[16px] bg-[var(--color-surface-muted)] p-1.5" role="group" aria-label="Account type">
            {[['VOLUNTEER','Volunteer',User],['ORGANIZATION','Organization',Building2]].map(([value,label,Icon]) => (
              <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)} className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] text-[13px] font-extrabold ${role === value ? 'bg-white text-[var(--color-navy)] shadow-[var(--shadow-2)]' : 'text-[#365985]'}`}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          <form onSubmit={onSubmit} className="mt-7 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="register-name" className="form-label">{role === 'VOLUNTEER' ? 'Full name' : 'Organization name'}</label><input id="register-name" name="name" autoComplete="name" required className="field" /></div>
              <div><label htmlFor="register-email" className="form-label">Email</label><input id="register-email" name="email" type="email" autoComplete="email" required className="field" /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="register-password" className="form-label">Password</label><input id="register-password" name="password" type="password" autoComplete="new-password" minLength={6} required className="field" /></div>
              <div><label htmlFor="register-phone" className="form-label">Phone</label><input id="register-phone" name="phone" type="tel" autoComplete="tel" required={role === 'ORGANIZATION'} className="field" /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="register-city" className="form-label">City</label><input id="register-city" name="city" autoComplete="address-level2" required={role === 'ORGANIZATION'} className="field" /></div>
              {role === 'ORGANIZATION' && <div><label htmlFor="register-category" className="form-label">Primary category</label><select id="register-category" name="category" required className="field"><option value="">Select category</option><option>Medical</option><option>Education</option><option>Emergency</option><option>Family Support</option><option>Disability Aid</option></select></div>}
            </div>
            {role === 'ORGANIZATION' && (
              <>
                <div><label htmlFor="register-id" className="form-label">Registration number</label><input id="register-id" name="registrationNumber" className="field" /></div>
                <div><label htmlFor="register-description" className="form-label">Mission and capacity</label><textarea id="register-description" name="description" required rows={4} className="field resize-y" /></div>
              </>
            )}
            <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? 'Creating account…' : `Join as ${role === 'VOLUNTEER' ? 'a volunteer' : 'an organization'}`}</button>
          </form>
          <p className="mt-6 text-center text-[13px] text-[#365985]">Already registered? <Link href="/auth/login" className="font-extrabold text-[var(--color-blue)]">Sign in</Link></p>
        </div>
      </div>
    </main>
  );
}
