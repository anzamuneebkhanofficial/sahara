'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import { AuthAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ArrowLeft, Building2, Heart, User } from 'lucide-react';

const schema = yup.object({
  email: yup.string().email('Enter a valid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
});

export default function LoginPage() {
  const [role, setRole] = useState('VOLUNTEER');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: yupResolver(schema) });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const res = role === 'VOLUNTEER'
        ? await AuthAPI.loginVolunteer(data)
        : await AuthAPI.loginOrganization(data);
      login(role === 'VOLUNTEER' ? res.user : res.organization, res.accessToken, res.refreshToken);
      toast.success('Signed in successfully');
      router.push(role === 'VOLUNTEER' ? '/dashboard/volunteer' : '/dashboard/organization');
    } catch (error) {
      toast.error(error.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen bg-[var(--color-surface-muted)] lg:grid-cols-[1.05fr_.95fr]">
      <section className="hidden overflow-hidden bg-[var(--color-navy)] lg:block">
        <div className="relative h-full">
          <img src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1400&q=85" alt="" width="1400" height="1800" className="h-full w-full object-cover opacity-75" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-navy)] via-transparent to-transparent" />
          <div className="absolute bottom-12 left-12 max-w-[520px] text-white">
            <p className="text-[12px] font-black text-[#a9c8ff]">Sahara network</p>
            <p className="mt-3 text-[34px] font-black leading-[1.05]">Coordination with dignity, evidence, and follow-through.</p>
          </div>
        </div>
      </section>
      <section className="flex items-center justify-center px-5 py-10 lg:bg-white">
        <div className="w-full max-w-[430px] rounded-[28px] border border-[var(--color-border)] bg-white p-6 shadow-[var(--shadow-1)] sm:p-9 lg:border-0 lg:p-0 lg:shadow-none">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 text-[13px] font-bold text-[var(--color-text-secondary)]"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
          <div className="mb-7 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[16px] bg-[var(--color-navy)]"><Heart className="h-5 w-5 fill-[var(--color-orange)] text-[var(--color-orange)]" /></span>
            <span className="text-[22px] font-black">Sahara</span>
          </div>
          <h1 className="text-[34px] font-black leading-tight">Welcome back</h1>
          <p className="mt-2 text-[14px] text-[#365985]">Sign in to manage reports or coordinate verified cases.</p>
          <div className="mt-7 grid grid-cols-2 rounded-[16px] bg-[var(--color-surface-muted)] p-1.5" role="group" aria-label="Account type">
            {[
              ['VOLUNTEER', 'Volunteer', User],
              ['ORGANIZATION', 'Organization', Building2],
            ].map(([value, label, Icon]) => (
              <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)} className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] text-[13px] font-extrabold ${role === value ? 'bg-white text-[var(--color-navy)] shadow-[var(--shadow-2)]' : 'text-[#365985]'}`}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div><label htmlFor="login-email" className="form-label">Email</label><input id="login-email" type="email" autoComplete="email" {...register('email')} className="field" placeholder="you@example.com" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'login-email-error' : undefined} />{errors.email && <p id="login-email-error" className="mt-1 text-[12px] text-[var(--color-error)]">{errors.email.message}</p>}</div>
            <div><label htmlFor="login-password" className="form-label">Password</label><input id="login-password" type="password" autoComplete="current-password" {...register('password')} className="field" placeholder="Enter your password" aria-invalid={!!errors.password} aria-describedby={errors.password ? 'login-password-error' : undefined} />{errors.password && <p id="login-password-error" className="mt-1 text-[12px] text-[var(--color-error)]">{errors.password.message}</p>}</div>
            <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? 'Signing in…' : 'Sign in'}</button>
          </form>
          <p className="mt-4 text-center text-[13px] text-[#365985]">
            Administrator? <Link href="/auth/admin/login" className="font-extrabold text-[var(--color-blue)]">Use admin sign-in</Link>
          </p>
          <p className="mt-6 text-center text-[13px] text-[#365985]">New to Sahara? <Link href="/auth/register" className="font-extrabold text-[var(--color-blue)]">Create an account</Link></p>
        </div>
      </section>
    </main>
  );
}
