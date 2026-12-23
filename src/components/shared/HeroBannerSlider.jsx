"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function HeroBannerSlider() {
  const rawSlides = [
    {
      id: "slide-welcome",
      title: "Welcome Back CoApexAI",
      image: "/banners/banner-welcome.webp",
      bgColor: "#FAFAFA",
      link: "/",
      isExternal: false,
      alt: "Welcome Back CoApexAI - School & Faculty Portal"
    },
    {
      id: "slide-scholarship",
      title: "CoLearner Scholarship Program",
      image: "/banners/banner-scholarship.webp",
      bgColor: "#5B4CE6",
      link: "https://CoLearner.gt.tc/",
      isExternal: true,
      alt: "Welcome to Our Scholarship Program - CoLearner Win up to 5000 Apply Now"
    }
  ];

  const extendedSlides = [...rawSlides, rawSlides[0]];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [withTransition, setWithTransition] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const isSwiping = useRef(false);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      handleNext();
    }, 3500);
    return () => clearInterval(interval);
  }, [isPaused, currentIndex]);

  const handleNext = () => {
    setWithTransition(true);
    setCurrentIndex((prev) => prev + 1);
  };

  const handlePrev = () => {
    setWithTransition(true);
    if (currentIndex === 0) {
      setWithTransition(false);
      setCurrentIndex(rawSlides.length);
      setTimeout(() => {
        setWithTransition(true);
        setCurrentIndex(rawSlides.length - 1);
      }, 20);
    } else {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleTransitionEnd = () => {
    if (currentIndex >= rawSlides.length) {
      setWithTransition(false);
      setCurrentIndex(0);
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.targetTouches[0].clientX;
    touchEndX.current = e.targetTouches[0].clientX;
    isSwiping.current = false;
    setIsPaused(true);
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.targetTouches[0].clientX;
    if (Math.abs(touchStartX.current - touchEndX.current) > 10) {
      isSwiping.current = true;
    }
  };

  const handleTouchEnd = () => {
    setIsPaused(false);
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 40) {
      handleNext();
    } else if (diff < -40) {
      handlePrev();
    }
    setTimeout(() => {
      isSwiping.current = false;
    }, 120);
  };

  const handleLinkClick = (e) => {
    if (isSwiping.current) {
      e.preventDefault();
    }
  };

  const activeDotIndex = currentIndex >= rawSlides.length ? 0 : currentIndex;

  return (
    <div
      className="relative mb-5 sm:mb-6 w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm select-none group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* 1.85:1 Cinema Flat on mobile, 2.39:1 Anamorphic Scope on PC/Tablet */}
      <div
        onTransitionEnd={handleTransitionEnd}
        className={`flex ${withTransition ? "transition-transform duration-500 ease-out" : ""}`}
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {extendedSlides.map((slide, idx) => {
          const slideContent = (
            <div
              className="relative w-full h-full flex items-center justify-center overflow-hidden"
              style={{ backgroundColor: slide.bgColor }}
            >
              <Image
                src={slide.image}
                alt={slide.alt}
                fill
                priority={idx === 0}
                sizes="(max-width: 768px) 100vw, 1200px"
                className="object-contain object-center"
              />
            </div>
          );

          return (
            <div
              key={`${slide.id}-${idx}`}
              className="relative min-w-full aspect-[1.85/1] md:aspect-[2.39/1]"
            >
              {slide.isExternal ? (
                <a
                  href={slide.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleLinkClick}
                  className="block relative w-full h-full cursor-pointer"
                  aria-label={slide.title}
                >
                  {slideContent}
                </a>
              ) : (
                <Link
                  href={slide.link}
                  onClick={handleLinkClick}
                  className="block relative w-full h-full cursor-pointer"
                  aria-label={slide.title}
                >
                  {slideContent}
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {/* Subtle Prev Arrow */}
      <button
        onClick={handlePrev}
        aria-label="Previous slide"
        className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-slate-900/45 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all hover:bg-slate-900/75 active:scale-95 z-10 cursor-pointer shadow-md"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      {/* Subtle Next Arrow */}
      <button
        onClick={handleNext}
        aria-label="Next slide"
        className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-slate-900/45 text-white backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all hover:bg-slate-900/75 active:scale-95 z-10 cursor-pointer shadow-md"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Pagination Indicator Dots */}
      <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 bg-slate-900/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
        {rawSlides.map((_, dotIdx) => (
          <button
            key={dotIdx}
            onClick={() => {
              setWithTransition(true);
              setCurrentIndex(dotIdx);
            }}
            aria-label={`Go to slide ${dotIdx + 1}`}
            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              activeDotIndex === dotIdx
                ? "w-6 bg-white shadow-xs"
                : "w-1.5 bg-white/55 hover:bg-white/85"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
