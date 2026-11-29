'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import { VolunteerAPI, PublicAPI } from '@/lib/api';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Link as LinkIcon,
  Plus,
  X,
  FileText,
  Save
} from 'lucide-react';

const caseEditSchema = yup.object().shape({
  title: yup.string().required('Case title is required').min(5, 'Title must be at least 5 characters'),
  category: yup.string().required('Aid category is required'),
  city: yup.string().required('City is required'),
  area: yup.string().required('Specific area/locality is required'),
  address: yup.string().optional(),
  story: yup.string().required('Case story is required').min(20, 'Please provide more details'),
  publicName: yup.string().optional(),
});

export default function EditCasePage() {
  const { id } = useParams();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [urls, setUrls] = useState([]);
  const [currentUrlInput, setCurrentUrlInput] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(caseEditSchema),
  });

  useEffect(() => {
    async function fetchCase() {
      try {
        const res = await PublicAPI.getCaseById(id);
        if (res?.case) {
          const c = res.case;
          reset({
            title: c.title || '',
            category: c.category || '',
            city: c.city || '',
            area: c.area || '',
            address: c.full_address || '',
            story: c.story || '',
            publicName: c.public_name || '',
          });

          if (c.source_video_url) {
            setUrls(c.source_video_url.split('\n').filter(Boolean));
          }
        }
      } catch (err) {
        toast.error('Failed to load case data');
      } finally {
        setLoading(false);
      }
    }
    if (id) fetchCase();
  }, [id, reset]);

  const handleAddUrl = (e) => {
    if (e) e.preventDefault();
    const trimmed = currentUrlInput.trim();
    if (!trimmed) return;

    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      toast.error('URL must start with http:// or https://');
      return;
    }

    if (urls.includes(trimmed)) {
      toast.error('This URL is already added');
      return;
    }

    setUrls((prev) => [...prev, trimmed]);
    setCurrentUrlInput('');
  };

  const handleRemoveUrl = (index) => {
    setUrls((prev) => prev.filter((_, idx) => idx !== index));
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      const payload = {
        title: data.title,
        publicName: data.publicName || 'Person in Need',
        category: data.category,
        city: data.city,
        area: data.area,
        fullAddress: data.address || null,
        story: data.story,
        sourceVideoUrl: urls.length > 0 ? urls.join('\n') : null,
      };

      await VolunteerAPI.updateCase(id, payload);
      toast.success('Case updated successfully!');
      router.push('/dashboard/volunteer');
    } catch (err) {
      toast.error(err.message || 'Failed to update case');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#1D3A6E] border-t-transparent mx-auto mb-4" />
        <p className="text-sm font-semibold text-[#4B5E7E]">Loading case information...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/dashboard/volunteer"
        className="inline-flex items-center gap-2 text-xs font-bold text-[#1D3A6E] hover:text-[#F28C28] transition"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Volunteer Dashboard
      </Link>

      <div className="rounded-3xl border border-[#D8E2EF] bg-white p-8 sm:p-10 shadow-sm space-y-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#F28C28]">Case Modification</span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F1E36]">Edit Humanitarian Case</h1>
          <p className="text-xs sm:text-sm text-[#4B5E7E]">
            Update location details, case narrative, or social media evidence links.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Section 1: Overview */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#F28C28]" /> 1. Case Basics
            </h2>

            <div>
              <label className="block text-xs font-bold text-[#0F1E36] mb-1">Case Title</label>
              <input
                type="text"
                {...register('title')}
                className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
              />
              {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F1E36] mb-1">Aid Category</label>
                <select
                  {...register('category')}
                  className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
                >
                  <option value="Medical">Medical Assistance &amp; Surgery</option>
                  <option value="Livelihood">Food &amp; Monthly Ration</option>
                  <option value="Emergency">Emergency &amp; Disaster Relief</option>
                  <option value="Education">Education &amp; Schooling</option>
                  <option value="Disability Aid">Disability Aids (Wheelchair, Hearing Aid)</option>
                  <option value="Family Support">Family Welfare &amp; Shelter</option>
                  <option value="Debt Relief">Debt Relief &amp; Livelihood</option>
                </select>
                {errors.category && <p className="mt-1 text-xs text-red-600">{errors.category.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1E36] mb-1">Beneficiary Public Name</label>
                <input
                  type="text"
                  {...register('publicName')}
                  className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Location */}
          <div className="space-y-4 pt-4 border-t border-[#EEF2F8]">
            <h2 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#F28C28]" /> 2. Precise Location &amp; Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0F1E36] mb-1">City</label>
                <input
                  type="text"
                  {...register('city')}
                  className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
                />
                {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1E36] mb-1">Area / Locality / Sector</label>
                <input
                  type="text"
                  {...register('area')}
                  className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
                />
                {errors.area && <p className="mt-1 text-xs text-red-600">{errors.area.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F1E36] mb-1">Full Address / Landmark</label>
              <input
                type="text"
                {...register('address')}
                className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
              />
            </div>
          </div>

          {/* Section 3: Story */}
          <div className="space-y-4 pt-4 border-t border-[#EEF2F8]">
            <div>
              <label className="block text-xs font-bold text-[#0F1E36] mb-1">Detailed Story &amp; Needs</label>
              <textarea
                {...register('story')}
                rows={4}
                className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
              />
              {errors.story && <p className="mt-1 text-xs text-red-600">{errors.story.message}</p>}
            </div>
          </div>

          {/* Section 4: URLs */}
          <div className="space-y-4 pt-4 border-t border-[#EEF2F8]">
            <h2 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
              <LinkIcon className="h-4 w-4 text-[#F28C28]" /> 3. Social Media Links
            </h2>

            <div className="flex gap-2">
              <input
                type="text"
                value={currentUrlInput}
                onChange={(e) => setCurrentUrlInput(e.target.value)}
                placeholder="https://www.tiktok.com/... or Instagram link"
                className="flex-1 rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddUrl}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D3A6E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#12264A] transition"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>

            {urls.length > 0 && (
              <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-[#EEF2F8] border border-[#D8E2EF]">
                {urls.map((u, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#D8E2EF] px-3 py-1.5 text-xs font-semibold text-[#1D3A6E] shadow-sm"
                  >
                    <LinkIcon className="h-3 w-3 text-[#F28C28]" />
                    <span className="max-w-[260px] truncate">{u}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveUrl(index)}
                      className="text-slate-400 hover:text-red-600 ml-1"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Save Button */}
          <div className="pt-4 border-t border-[#EEF2F8]">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 w-full rounded-xl bg-[#F28C28] py-3.5 text-base font-bold text-white shadow-md hover:bg-[#DE7716] transition disabled:opacity-50"
            >
              <Save className="h-5 w-5" />
              {saving ? 'Saving Changes...' : 'Save Case Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
