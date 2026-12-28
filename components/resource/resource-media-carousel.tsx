"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand, Play } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

export function ResourceMediaCarousel({ title, images, videos, openImage }: {
  title: string;
  images: string[];
  videos: string[];
  openImage: (url: string) => void;
}) {
  const media = [
    ...images.map((url, index) => ({ url, label: "Image " + (index + 1), video: false })),
    ...videos.map((url, index) => ({ url, label: "Video " + (index + 1), video: true })),
  ];
  const viewport = useRef<HTMLDivElement>(null);
  const thumbnails = useRef<HTMLDivElement>(null);
  const currentIndex = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [visitedVideos, setVisitedVideos] = useState<number[]>(images.length ? [] : [0]);

  useEffect(() => {
    const strip = thumbnails.current;
    const thumbnail = strip?.children[activeIndex] as HTMLElement | undefined;
    if (!strip || !thumbnail) return;
    const left = thumbnail.offsetLeft;
    const right = left + thumbnail.offsetWidth;
    if (left < strip.scrollLeft) strip.scrollTo({ left });
    else if (right > strip.scrollLeft + strip.clientWidth) strip.scrollTo({ left: right - strip.clientWidth });
  }, [activeIndex]);

  function show(index: number) {
    if (index < 0 || index >= media.length) return;
    const track = viewport.current;
    if (!track) return;
    track.children[currentIndex.current]?.querySelector("video")?.pause();
    track.scrollTo({ left: index * track.clientWidth });
  }

  function syncActiveSlide() {
    const track = viewport.current;
    if (!track?.clientWidth) return;
    const index = Math.max(0, Math.min(media.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
    if (currentIndex.current === index) return;
    const previous = track.children[currentIndex.current];
    previous?.querySelector("video")?.pause();
    if (previous?.contains(document.activeElement)) track.focus({ preventScroll: true });
    currentIndex.current = index;
    setActiveIndex(index);
    if (media[index].video) {
      setVisitedVideos((visited) => visited.includes(index) ? visited : [...visited, index]);
    }
  }

  function navigate(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLVideoElement) return;
    const index = event.key === "ArrowLeft" ? currentIndex.current - 1
      : event.key === "ArrowRight" ? currentIndex.current + 1
      : event.key === "Home" ? 0
      : event.key === "End" ? media.length - 1
      : null;
    if (index === null || media.length < 2) return;
    event.preventDefault();
    const strip = thumbnails.current;
    if (strip?.contains(document.activeElement)) {
      (strip.children[index] as HTMLElement | undefined)?.focus({ preventScroll: true });
    }
    show(index);
  }

  if (!media.length) return null;

  return <section aria-label="Resource media carousel" className="detail-gallery" onKeyDown={navigate}>
    <div className="media-frame">
      <div className="media-track" ref={viewport} tabIndex={media.length > 1 ? 0 : undefined} onScroll={syncActiveSlide}>
        {media.map(({ url, label, video }, index) => <div className="media-slide" key={url} inert={activeIndex !== index}>
          {video ? (index === activeIndex || visitedVideos.includes(index)) && (
            <video src={url} aria-label={title + " " + label.toLowerCase()} controls playsInline preload="metadata" />
          ) : <button type="button" className="media-open" aria-label={"Open " + label.toLowerCase() + " fullscreen"} onClick={() => openImage(url)}>
            <Image src={url} alt={title + " " + label.toLowerCase()} fill sizes="(min-width: 881px) 820px, 95vw" preload={index === 0} draggable={false} />
            <span className="image-expand"><Expand size={18} aria-hidden="true" /></span>
          </button>}
        </div>)}
      </div>
      {media.length > 1 && <>
        <button type="button" className="media-arrow media-previous" aria-label="Previous media" aria-disabled={activeIndex === 0} onClick={() => show(currentIndex.current - 1)}><ChevronLeft size={19} aria-hidden="true" /></button>
        <button type="button" className="media-arrow media-next" aria-label="Next media" aria-disabled={activeIndex === media.length - 1} onClick={() => show(currentIndex.current + 1)}><ChevronRight size={19} aria-hidden="true" /></button>
      </>}
      <span className="media-counter" aria-live="polite">{activeIndex + 1} / {media.length}</span>
    </div>
    <div className="media-thumbnails" ref={thumbnails} role="group" aria-label="Media thumbnails">
      {media.map(({ url, label, video }, index) => (
        <button type="button" className="media-thumbnail" key={url} aria-label={"Show " + label.toLowerCase()} aria-pressed={index === activeIndex} onClick={() => show(index)}>
          {video ? <>
            <video src={url + "#t=0.001"} preload="metadata" muted playsInline aria-hidden="true" />
            <span className="media-thumbnail-play"><Play size={14} fill="currentColor" aria-hidden="true" /></span>
          </> : <Image src={url} alt="" fill sizes="84px" draggable={false} />}
        </button>
      ))}
    </div>
  </section>;
}
