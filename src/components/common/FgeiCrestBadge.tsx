import React, { useEffect, useState } from 'react';
import { store } from '../../lib/store';

interface FgeiCrestBadgeProps {
  className?: string;
}

export const FgeiCrestBadge: React.FC<FgeiCrestBadgeProps> = ({ className = 'w-11 h-11' }) => {
  const [logoUrl, setLogoUrl] = useState<string | undefined>(() => store.getSiteMedia().logoUrl);
  const [mediaLoaded, setMediaLoaded] = useState<boolean>(() => store.isSiteMediaLoaded());
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const sync = () => {
      const nextUrl = store.getSiteMedia().logoUrl;
      setMediaLoaded(store.isSiteMediaLoaded());
      setLogoUrl((prev) => {
        if (prev !== nextUrl) {
          setLoadFailed(false);
        }
        return nextUrl;
      });
    };
    sync();
    return store.subscribe(sync);
  }, []);

  if (logoUrl && !loadFailed) {
    return (
      <img
        src={logoUrl}
        alt="FGEI (C/G) Directorate Official Crest"
        className={`${className} object-contain`}
        referrerPolicy="no-referrer"
        onError={() => setLoadFailed(true)}
      />
    );
  }

  if (!mediaLoaded) {
    return (
      <div
        className={`${className} rounded-full bg-[rgba(10,92,54,0.10)] border border-[rgba(10,92,54,0.20)]`}
        aria-hidden="true"
      />
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="FGEI (C/G) Directorate Official Crest"
    >
      <defs>
        <linearGradient id="fgeiGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E5C558" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#B38B1D" />
        </linearGradient>
        <linearGradient id="fgeiEmeraldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0D7243" />
          <stop offset="100%" stopColor="#074227" />
        </linearGradient>
      </defs>

      {/* Outer Gold Ring */}
      <circle cx="60" cy="60" r="57" fill="url(#fgeiGoldGrad)" />
      {/* Deep Emerald Outer Band */}
      <circle cx="60" cy="60" r="52" fill="url(#fgeiEmeraldGrad)" />
      {/* Inner Gold Rim */}
      <circle cx="60" cy="60" r="39" fill="none" stroke="#D4AF37" strokeWidth="1.8" />
      {/* Crisp White Center Shield Field */}
      <circle cx="60" cy="60" r="37" fill="#FFFFFF" />

      {/* Top Arc Label */}
      <path id="fgeiTopArc" d="M 17,60 A 43,43 0 1,1 103,60" fill="none" />
      <text
        fill="#FFFFFF"
        fontSize="7.4"
        fontWeight="800"
        letterSpacing="1.2"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        <textPath href="#fgeiTopArc" startOffset="50%" textAnchor="middle">
          FGEI (C/G) DIRECTORATE
        </textPath>
      </text>

      {/* Bottom Arc Label */}
      <path id="fgeiBottomArc" d="M 21,66 A 39,39 0 0,0 99,66" fill="none" />
      <text
        fill="#D4AF37"
        fontSize="6.6"
        fontWeight="800"
        letterSpacing="0.8"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        <textPath href="#fgeiBottomArc" startOffset="50%" textAnchor="middle">
          PESHAWAR CANTT
        </textPath>
      </text>

      {/* Laurel Leaves Left & Right */}
      <path
        d="M34 73 C28 63 29 49 38 40 C35 50 36 62 41 70 Z"
        fill="#0A5C36"
        opacity="0.9"
      />
      <path
        d="M86 73 C92 63 91 49 82 40 C85 50 84 62 79 70 Z"
        fill="#0A5C36"
        opacity="0.9"
      />

      {/* Center Academic Torch & Star */}
      <path d="M58 34 L62 34 L61 48 L59 48 Z" fill="#0A5C36" />
      <path d="M60 26 C63 30 63 34 60 36 C57 34 57 30 60 26 Z" fill="#D4AF37" />

      {/* Open Academic Book */}
      <path
        d="M40 53 Q50 49 60 54 Q70 49 80 53 L80 71 Q70 67 60 72 Q50 67 40 71 Z"
        fill="#0A5C36"
      />
      <path
        d="M43 56 Q51 53 59 57 L59 69 Q51 65 43 68 Z"
        fill="#FFFFFF"
      />
      <path
        d="M77 56 Q69 53 61 57 L61 69 Q69 65 77 68 Z"
        fill="#FFFFFF"
      />

      {/* Gold Ribbon Scroll Under Book */}
      <rect x="42" y="75" width="36" height="9" rx="4.5" fill="url(#fgeiGoldGrad)" />
      <text
        x="60"
        y="81.8"
        textAnchor="middle"
        fill="#072B1B"
        fontSize="6.2"
        fontWeight="900"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        FGPHS
      </text>
    </svg>
  );
};
