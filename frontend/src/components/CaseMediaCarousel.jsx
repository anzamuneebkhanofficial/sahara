'use client';

import { useRef, useState } from 'react';
import { A11y, Keyboard, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Video as VideoIcon } from 'lucide-react';

function isVideo(media) {
  if (media.type === 'video') return true;
  return /\.(mp4|mov|webm|m4v|ogg)(\?.*)?$/i.test(media.url);
}

export function CaseMediaCarousel({ media = [], title }) {
  const swiperRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (media.length === 0) {
    return (
      <div className="case-media-empty" role="img" aria-label="No case media available">
        <ImageIcon aria-hidden="true" />
        <span>No supporting media was provided</span>
      </div>
    );
  }

  return (
    <div className="case-media-gallery" role="group" aria-label={`Case evidence: ${media.length} item${media.length === 1 ? '' : 's'}`}>
      <Swiper
        modules={[A11y, Keyboard, Pagination]}
        pagination={{ clickable: true }}
        keyboard={{ enabled: true }}
        onSwiper={(swiper) => { swiperRef.current = swiper; }}
        onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
        a11y={{
          prevSlideMessage: 'Show previous evidence',
          nextSlideMessage: 'Show next evidence',
          firstSlideMessage: 'This is the first evidence item',
          lastSlideMessage: 'This is the last evidence item',
          paginationBulletMessage: 'Show evidence item {{index}}',
        }}
        watchOverflow
        slidesPerView={1}
        className="case-media-swiper"
      >
        {media.map((item, index) => (
          <SwiperSlide key={item.id || item.url}>
            <div className="case-media-frame">
              {isVideo(item) ? (
                <video
                  src={item.url}
                  controls
                  playsInline
                  preload="metadata"
                  width="1280"
                  height="720"
                  aria-label={`${title} video evidence ${index + 1}`}
                >
                  {item.caption_url && <track kind="captions" src={item.caption_url} srcLang="en" label="English captions" default />}
                </video>
              ) : (
                <img
                  src={item.url}
                  alt={item.alt_text || item.description || `${title} evidence ${index + 1}`}
                  width="1280"
                  height="720"
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  decoding="async"
                />
              )}
              <span className="case-media-kind">
                {isVideo(item) ? <VideoIcon aria-hidden="true" /> : <ImageIcon aria-hidden="true" />}
                {isVideo(item) ? 'Video' : 'Photo'} {index + 1} of {media.length}
              </span>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
      {media.length > 1 && (
        <div className="case-media-controls" aria-label="Evidence navigation">
          <button
            type="button"
            className="case-media-control"
            aria-label="Show previous evidence"
            disabled={activeIndex === 0}
            onClick={() => swiperRef.current?.slidePrev()}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <span className="case-media-counter" aria-live="polite" aria-atomic="true">{activeIndex + 1} / {media.length}</span>
          <button
            type="button"
            className="case-media-control"
            aria-label="Show next evidence"
            disabled={activeIndex === media.length - 1}
            onClick={() => swiperRef.current?.slideNext()}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
