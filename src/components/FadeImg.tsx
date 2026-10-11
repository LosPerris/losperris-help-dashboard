'use client';

import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
};

/** URLs already shown once in this tab — skip the fade flash on remount. */
const seen = new Set<string>();

/** Remote images fade in when they finish loading instead of popping in. */
export function FadeImg({ src, alt = '', className = '', onLoad, onError, ...rest }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(() => seen.has(src));

  useEffect(() => {
    let cancel = false;

    if (seen.has(src)) {
      setReady(true);
      return;
    }

    setReady(false);
    const img = ref.current;
    if (!img) return;

    const markReady = () => {
      if (cancel) return;
      seen.add(src);
      setReady(true);
    };

    // Cached images often skip a late onLoad; complete + decode cover that case.
    if (img.complete && img.naturalWidth > 0) {
      markReady();
      return () => {
        cancel = true;
      };
    }

    if (typeof img.decode === 'function') {
      img.decode().then(markReady).catch(markReady);
    }

    return () => {
      cancel = true;
    };
  }, [src]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...rest}
      ref={ref}
      src={src}
      alt={alt}
      onLoad={(e) => {
        seen.add(src);
        setReady(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        setReady(true);
        onError?.(e);
      }}
      className={`lp-fade-img ${ready ? 'is-ready' : ''} ${className}`.trim()}
    />
  );
}
