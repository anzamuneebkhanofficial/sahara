import Link from 'next/link';
import { ArrowRight, MapPin, Image as ImageIcon } from 'lucide-react';

function isVideo(item) {
  return item.primary_media_type === 'video' || /\.(mp4|mov|webm|m4v|ogg)(\?.*)?$/i.test(item.primary_media_url || '');
}

export function CaseCard({ item, href = `/cases/${item.id}` }) {
  return (
    <article className="case-card">
      <Link href={href} className="case-card-link" aria-label={`View case: ${item.title}`}>
        <div className="case-card-media">
          {item.primary_media_url ? (
            isVideo(item) ? (
              <video src={item.primary_media_url} muted playsInline preload="metadata" width="640" height="420" aria-hidden="true" />
            ) : (
              <img src={item.primary_media_url} alt="" width="640" height="420" loading="lazy" decoding="async" />
            )
          ) : (
            <div className="case-card-placeholder">
              <ImageIcon aria-hidden="true" />
              <span>Case evidence</span>
            </div>
          )}
          <span className="case-card-category">{item.category}</span>
        </div>
        <div className="case-card-content">
          <div className="case-card-location"><MapPin aria-hidden="true" />{item.city || 'Location not specified'}</div>
          <h3 className="case-card-title">{item.title}</h3>
          <p className="case-card-story">{item.story || 'No case background has been provided.'}</p>
          <div className="case-card-footer">
            <span>Reported by {item.volunteer_name || 'Volunteer'}</span>
            <span className="case-card-action">View case <ArrowRight aria-hidden="true" /></span>
          </div>
        </div>
      </Link>
    </article>
  );
}
