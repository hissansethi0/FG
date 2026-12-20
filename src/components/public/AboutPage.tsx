import React, { useEffect, useState } from 'react';
import { Award, Shield, Users } from 'lucide-react';
import { store } from '../../lib/store';
import { SiteMediaSettings } from '../../types';

export const AboutPage: React.FC = () => {
  const [siteMedia, setSiteMedia] = useState<SiteMediaSettings>(() => store.getSiteMedia());

  useEffect(() => {
    const sync = () => setSiteMedia(store.getSiteMedia());
    sync();
    return store.subscribe(sync);
  }, []);

  const campusBanner = siteMedia.campusTourUrl || siteMedia.heroBannerUrl;
  const galleryPhotos = siteMedia.gallery || [];

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 sm:py-12 space-y-10 sm:space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-widest text-[#0A5C36] block">
          FGEI (C/G) Directorate
        </span>
        <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          FG PUBLIC HIGH SCHOOL (BOYS) KHYBER ROAD PESHAWAR CANTT.
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Established to deliver world-class secondary education to young boys in Peshawar Cantonment and surrounding regions, balancing academic brilliance with discipline and character development.
        </p>
      </div>

      {campusBanner && (
        <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-[#0B2E22] relative">
          {(siteMedia.campusTourFit === 'contain' || (!siteMedia.campusTourUrl && siteMedia.heroBannerFit === 'contain')) && (
            <img
              src={campusBanner}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-md scale-105 opacity-45"
              referrerPolicy="no-referrer"
            />
          )}
          <img
            src={campusBanner}
            alt="FG Public High School (Boys) Peshawar Cantt Campus"
            className={`relative w-full h-56 sm:h-80 ${
              siteMedia.campusTourFit === 'contain' ||
              (!siteMedia.campusTourUrl && siteMedia.heroBannerFit === 'contain')
                ? 'object-contain'
                : 'object-cover'
            }`}
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 p-6 rounded-xl space-y-2.5 shadow-xs hover:shadow-md transition-all">
          <div className="w-10 h-10 rounded-lg bg-[rgba(212,175,55,0.16)] text-[#9B7B16] flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Academic Distinction</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Consistent top ranks in Federal Board of Intermediate and Secondary Education (FBISE) matriculation examinations.
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-6 rounded-xl space-y-2.5 shadow-xs hover:shadow-md transition-all">
          <div className="w-10 h-10 rounded-lg bg-[rgba(10,92,54,0.10)] text-[#0A5C36] flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Garrison Discipline</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Character development, punctuality, physical training, and leadership grooming in an organized garrison campus environment.
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-6 rounded-xl space-y-2.5 shadow-xs hover:shadow-md transition-all">
          <div className="w-10 h-10 rounded-lg bg-[rgba(10,92,54,0.10)] text-[#0A5C36] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Digital Governance</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Modern automated portal managing 11 class section dashboards, verified student transcripts, faculty remarks, and campus security.
          </p>
        </div>
      </div>

      <div className="bg-[#0A5C36] text-white rounded-2xl overflow-hidden shadow-lg border border-[#147A4B] grid grid-cols-1 md:grid-cols-12">
        {siteMedia.principalPhotoUrl && (
          <div className="md:col-span-5 bg-[#072B1B] min-h-[240px] flex items-center justify-center overflow-hidden relative">
            {siteMedia.principalPhotoFit === 'contain' && (
              <img
                src={siteMedia.principalPhotoUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-md scale-105 opacity-40"
                referrerPolicy="no-referrer"
              />
            )}
            <img
              src={siteMedia.principalPhotoUrl}
              alt={
                siteMedia.principalName
                  ? `${siteMedia.principalName} — ${siteMedia.principalTitle || 'Principal'}`
                  : 'Principal Portrait'
              }
              className={`relative w-full h-full ${
                siteMedia.principalPhotoFit === 'contain'
                  ? 'object-contain'
                  : 'object-cover object-top'
              }`}
              referrerPolicy="no-referrer"
            />
          </div>
        )}
        <div
          className={`${
            siteMedia.principalPhotoUrl ? 'md:col-span-7' : 'md:col-span-12'
          } p-6 sm:p-8 flex flex-col justify-center space-y-5`}
        >
          <h2 className="font-display text-xl font-extrabold text-white border-b border-[rgba(255,255,255,0.18)] pb-3">
            Principal&apos;s Message
          </h2>
          <blockquote className="text-sm text-emerald-50 italic leading-relaxed pl-4 border-l-2 border-[#D4AF37]">
            &ldquo;
            {siteMedia.principalMessage ||
              'At FG Public High School (Boys) Peshawar Cantt, we believe that education is not merely the acquisition of textbook knowledge, but the transformation of character. Our dedicated faculty works tirelessly to nurture young minds in Science, Mathematics, Literature, and Ethics, ensuring every student becomes an asset to the Nation.'}
            &rdquo;
          </blockquote>
          <div className="text-xs text-[#D4AF37] font-bold tracking-wide">
            — {siteMedia.principalName ? `${siteMedia.principalName}, ` : ''}
            {siteMedia.principalTitle || 'Principal'}, FG Public High School (Boys) Peshawar Cantt
          </div>
        </div>
      </div>

      {galleryPhotos.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#0A5C36]">
                Campus Gallery
              </span>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                Inside Our Campus
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {galleryPhotos.map((photo) => (
              <div
                key={photo.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs"
              >
                <div
                  className={`aspect-video overflow-hidden ${
                    photo.fitMode === 'contain' ? 'bg-[#072B1B]' : 'bg-slate-100'
                  }`}
                >
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    className={`w-full h-full ${
                      photo.fitMode === 'contain' ? 'object-contain' : 'object-cover'
                    }`}
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-3.5 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0A5C36]">
                    {photo.category}
                  </span>
                  <h3 className="font-bold text-slate-900 text-sm">{photo.title}</h3>
                  {photo.caption && (
                    <p className="text-xs text-slate-600 leading-relaxed">{photo.caption}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
