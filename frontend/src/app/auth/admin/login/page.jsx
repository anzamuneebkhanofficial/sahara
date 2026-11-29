'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import { AuthAPI } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft, KeyRound } from 'lucide-react';

const adminSchema = yup.object().shape({
  email: yup.string().email('Please enter a valid email address').required('Admin email is required'),
  password: yup.string().required('Admin master password is required'),
});

export default function AdminLoginPage() {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(adminSchema),
  });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const res = await AuthAPI.loginAdmin(data);
      login(res.admin, res.accessToken, res.refreshToken);
      toast.success('Admin console authenticated');
      router.push('/dashboard/admin');
    } catch (err) {
      toast.error(err.message || 'Administrator authorization failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 rounded-2xl border border-[#D8E2EF] bg-white p-8 sm:p-10 shadow-lg">
        
        <div className="text-center space-y-3">
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-[#4B5E7E] hover:text-[#1D3A6E] transition mb-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Public Platform
          </Link>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F1E36] text-[#F28C28] shadow-sm">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-[#0F1E36]">Sahara Governance Console</h1>
          <p className="text-xs text-[#4B5E7E]">Restricted administrator gate for case verification and NGO approvals</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#0F1E36] mb-1">Administrator Email</label>
            <input
              type="email"
              {...register('email')}
              placeholder="admin@sahara-relief.org"
              className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none focus:ring-1 focus:ring-[#1D3A6E] transition"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F1E36] mb-1">Administrator password</label>
            <input
              type="password"
              {...register('password')}
              placeholder="Enter your administrator password"
              className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none focus:ring-1 focus:ring-[#1D3A6E] transition"
            />
            <p className="mt-1 text-xs text-[#4B5E7E]">Enter the password itself, not the stored password hash.</p>
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0F1E36] py-3 text-sm font-bold text-white shadow-md hover:bg-[#1D3A6E] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <KeyRound className="h-4 w-4 text-[#F28C28]" />
            {loading ? 'Verifying Credentials...' : 'Access Admin Console'}
          </button>
        </form>
      </div>
    </div>
  );
}
