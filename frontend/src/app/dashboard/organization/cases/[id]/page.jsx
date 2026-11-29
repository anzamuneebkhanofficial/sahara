import { Suspense } from 'react';
import { CaseDetailContent } from '@/app/cases/[id]/page';

export default function OrganizationCasePage() {
  return (
    <Suspense fallback={<div className="container-shell py-16 text-center text-sm text-[#365985]">Loading case…</div>}>
      <CaseDetailContent dashboardBase="/dashboard/organization" />
    </Suspense>
  );
}
