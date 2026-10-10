'use client';

import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
};

/** Remote images fade in when they finish loading instead of popping in. */
export function FadeImg({ src, alt = '', className = '', onLoad, ...rest }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
    const img = ref.current;
    if (img?.complete && img.naturalWidth > 0) setReady(true);
  }, [src]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...rest}
      ref={ref}
      src={src}
      alt={alt}
      onLoad={(e) => {
        setReady(true);
        onLoad?.(e);
      }}
      className={`lp-fade-img ${ready ? 'is-ready' : ''} ${className}`.trim()}
    />
  );
}
