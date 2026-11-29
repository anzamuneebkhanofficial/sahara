'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { toast } from 'sonner';
import { VolunteerAPI, uploadMultipleMedia } from '@/lib/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  Video as VideoIcon,
  Plus,
  X,
  MapPin,
  Link as LinkIcon,
  CheckCircle2,
  AlertCircle,
  FileText
} from 'lucide-react';

const caseSchema = yup.object().shape({
  title: yup.string().required('Case title is required').min(5, 'Title must be at least 5 characters'),
  category: yup.string().required('Aid category is required'),
  city: yup.string().required('City is required'),
  area: yup.string().required('Specific area/locality is required (e.g. UET Scheme #2)'),
  address: yup.string().optional(),
  story: yup.string().required('Case story and details are required').min(20, 'Please provide more details'),
  beneficiaryName: yup.string().optional(),
  beneficiaryPhone: yup.string().optional(),
});

export default function NewCasePage() {
  // URLs Array State (Multiple TikTok / Social Media links)
  const [urls, setUrls] = useState([]);
  const [currentUrlInput, setCurrentUrlInput] = useState('');

  // Dual Separate Media Arrays (Images and Videos)
  const [imageFiles, setImageFiles] = useState([]);
  const [videoFiles, setVideoFiles] = useState([]);

  const [uploading, setUploading] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(caseSchema),
  });

  // URL Tag Management: Add on Enter or click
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

  const handleRemoveUrl = (indexToRemove) => {
    setUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleUrlKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddUrl();
    }
  };

  // Image Selection (Bulk or Single)
  const handleImageSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length > 0) {
      setImageFiles((prev) => [...prev, ...selected]);
    }
  };

  const handleRemoveImage = (index) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Video Selection (Bulk or Single)
  const handleVideoSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length > 0) {
      setVideoFiles((prev) => [...prev, ...selected]);
    }
  };

  const handleRemoveVideo = (index) => {
    setVideoFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Form Submission
  const onSubmit = async (data) => {
    if (imageFiles.length === 0 && videoFiles.length === 0 && urls.length === 0) {
      toast.error('Please provide at least one piece of evidence (image, video, or social media link)');
      return;
    }

    setUploading(true);
    try {
      let uploadedMediaList = [];

      // 1. Upload all selected images
      if (imageFiles.length > 0) {
        setUploadStatusText(`Uploading ${imageFiles.length} image(s) to Cloudinary...`);
        const uploadedImages = await uploadMultipleMedia(imageFiles, (curr, total, name) => {
          setUploadStatusText(`Uploading image ${curr} of ${total}: ${name}`);
        });
        uploadedMediaList = [...uploadedMediaList, ...uploadedImages];
      }

      // 2. Upload all selected videos
      if (videoFiles.length > 0) {
        setUploadStatusText(`Uploading ${videoFiles.length} video(s) to Cloudinary...`);
        const uploadedVideos = await uploadMultipleMedia(videoFiles, (curr, total, name) => {
          setUploadStatusText(`Uploading video ${curr} of ${total}: ${name}`);
        });
        uploadedMediaList = [...uploadedMediaList, ...uploadedVideos];
      }

      setUploadStatusText('Submitting case record to Sahara database...');

      // 3. Prepare payload
      const payload = {
        title: data.title,
        publicName: data.beneficiaryName || 'Person in Need',
        category: data.category,
        city: data.city,
        area: data.area,
        fullAddress: data.address || null,
        story: data.story,
        // Store multiple URLs joined with newline
        sourceVideoUrl: urls.length > 0 ? urls.join('\n') : null,
        beneficiaryName: data.beneficiaryName || null,
        beneficiaryPhone: data.beneficiaryPhone || null,
        internalNotes: data.address ? `Complete Address: ${data.address}` : null,
        media: uploadedMediaList,
      };

      await VolunteerAPI.createCase(payload);
      toast.success('Case submitted successfully with all evidence attached!');
      router.push('/dashboard/volunteer');
    } catch (err) {
      toast.error(err.message || 'Failed to submit case');
    } finally {
      setUploading(false);
      setUploadStatusText('');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/dashboard/volunteer"
        className="inline-flex items-center gap-2 text-xs font-bold text-[#1D3A6E] hover:text-[#F28C28] transition"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      <div className="rounded-3xl border border-[#D8E2EF] bg-white p-8 sm:p-10 shadow-sm space-y-8">
        {/* Header */}
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#F28C28]">Evidence &amp; Case Filing</span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F1E36]">Report a Humanitarian Case</h1>
          <p className="text-xs sm:text-sm text-[#4B5E7E]">
            Provide complete details, exact location address, social media links, and upload all images and videos.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* SECTION 1: Case Overview */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#F28C28]" /> 1. Case Basics
            </h2>

            <div>
              <label className="block text-xs font-bold text-[#0F1E36] mb-1">Case Title</label>
              <input
                type="text"
                {...register('title')}
                placeholder="e.g. Elderly vendor in Lahore requiring emergency surgery"
                className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
              />
              {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F1E36] mb-1">Aid Category</label>
              <select
                {...register('category')}
                className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
              >
                <option value="">Select Category</option>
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
          </div>

          {/* SECTION 2: Exact Location & Address */}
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
                  placeholder="e.g. Lahore, Karachi, Rawalpindi"
                  className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
                />
                {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0F1E36] mb-1">
                  Area / Locality / Sector <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  {...register('area')}
                  placeholder="e.g. UET Scheme #2, G.T. Road / Gulberg III"
                  className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
                />
                {errors.area && <p className="mt-1 text-xs text-red-600">{errors.area.message}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0F1E36] mb-1">
                Full Street Address / Landmark (For Verification Team)
              </label>
              <input
                type="text"
                {...register('address')}
                placeholder="e.g. House #14, Street 3, Near Jamia Masjid, UET Scheme 2"
                className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
              />
            </div>
          </div>

          {/* SECTION 3: Detailed Story */}
          <div className="space-y-4 pt-4 border-t border-[#EEF2F8]">
            <div>
              <label className="block text-xs font-bold text-[#0F1E36] mb-1">Detailed Story &amp; Current Situation</label>
              <textarea
                {...register('story')}
                rows={4}
                placeholder="Explain the individual's situation in detail, what immediate assistance is required, and any background context..."
                className="w-full rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
              />
              {errors.story && <p className="mt-1 text-xs text-red-600">{errors.story.message}</p>}
            </div>
          </div>

          {/* SECTION 4: Social Media Links (Multiple URLs Tag System) */}
          <div className="space-y-4 pt-4 border-t border-[#EEF2F8]">
            <div>
              <h2 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
                <LinkIcon className="h-4 w-4 text-[#F28C28]" /> 3. Social Media URLs (TikTok, Instagram, Twitter)
              </h2>
              <p className="text-xs text-[#4B5E7E] mt-0.5">
                Paste any viral post link and press <span className="font-bold text-[#1D3A6E]">Enter</span> or click <span className="font-bold text-[#1D3A6E]">Add Link</span>. You can add multiple reference URLs.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={currentUrlInput}
                onChange={(e) => setCurrentUrlInput(e.target.value)}
                onKeyDown={handleUrlKeyDown}
                placeholder="https://www.tiktok.com/@user/video/... or Instagram link"
                className="flex-1 rounded-xl border border-[#D8E2EF] bg-[#F8FAFD] px-4 py-2.5 text-sm text-[#0F1E36] focus:bg-white focus:border-[#1D3A6E] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddUrl}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D3A6E] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#12264A] transition"
              >
                <Plus className="h-4 w-4" /> Add Link
              </button>
            </div>

            {/* Render added URLs as interactive pills */}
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
                      className="text-slate-400 hover:text-red-600 transition ml-1"
                      title="Remove link"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 5: Separate Media Upload Areas (Images & Videos) */}
          <div className="space-y-6 pt-4 border-t border-[#EEF2F8]">
            <h2 className="text-base font-bold text-[#0F1E36] flex items-center gap-2">
              <Upload className="h-4 w-4 text-[#F28C28]" /> 4. Media Evidence Upload
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* ZONE A: IMAGES UPLOAD (Bulk or Single) */}
              <div className="rounded-2xl border-2 border-dashed border-[#D8E2EF] bg-[#F8FAFD] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-[#1D3A6E]" />
                    <h3 className="text-sm font-bold text-[#0F1E36]">Images (Photos &amp; Documents)</h3>
                  </div>
                  <span className="text-[11px] font-bold text-[#4B5E7E]">Multiple allowed</span>
                </div>

                <label className="flex flex-col items-center justify-center p-4 border border-[#D8E2EF] rounded-xl bg-white hover:bg-[#EEF2F8] cursor-pointer transition text-center space-y-1">
                  <Upload className="h-6 w-6 text-[#1D3A6E]" />
                  <span className="text-xs font-bold text-[#1D3A6E]">Click to select images</span>
                  <span className="text-[10px] text-[#4B5E7E]">PNG, JPG, JPEG, WEBP (Single or Bulk)</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>

                {/* Selected Images List */}
                {imageFiles.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#1D3A6E]">{imageFiles.length} image(s) selected:</div>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                      {imageFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#D8E2EF] text-xs"
                        >
                          <span className="truncate max-w-[200px] text-[#0F1E36]">{file.name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ZONE B: VIDEOS UPLOAD (Bulk or Single) */}
              <div className="rounded-2xl border-2 border-dashed border-[#D8E2EF] bg-[#F8FAFD] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <VideoIcon className="h-5 w-5 text-[#F28C28]" />
                    <h3 className="text-sm font-bold text-[#0F1E36]">Videos (Distress Footage)</h3>
                  </div>
                  <span className="text-[11px] font-bold text-[#4B5E7E]">Multiple allowed</span>
                </div>

                <label className="flex flex-col items-center justify-center p-4 border border-[#D8E2EF] rounded-xl bg-white hover:bg-[#EEF2F8] cursor-pointer transition text-center space-y-1">
                  <Upload className="h-6 w-6 text-[#F28C28]" />
                  <span className="text-xs font-bold text-[#1D3A6E]">Click to select videos</span>
                  <span className="text-[10px] text-[#4B5E7E]">MP4, MOV, WEBM (Single or Bulk)</span>
                  <input
                    type="file"
                    accept="video/*"
                    multiple
                    onChange={handleVideoSelect}
                    className="hidden"
                  />
                </label>

                {/* Selected Videos List */}
                {videoFiles.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#1D3A6E]">{videoFiles.length} video(s) selected:</div>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                      {videoFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#D8E2EF] text-xs"
                        >
                          <span className="truncate max-w-[200px] text-[#0F1E36]">{file.name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveVideo(idx)}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Submission Button */}
          <div className="pt-4 border-t border-[#EEF2F8]">
            <button
              type="submit"
              disabled={uploading}
              className="w-full rounded-xl bg-[#F28C28] py-3.5 text-base font-bold text-white shadow-md hover:bg-[#DE7716] transition disabled:opacity-50"
            >
              {uploading ? uploadStatusText || 'Uploading media & submitting...' : 'Submit Case for Verification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
