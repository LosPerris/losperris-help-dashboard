import Link from 'next/link';

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/LosPerris-minimal.svg"
      alt=""
      width={size}
      height={size}
      className="inline-block object-contain"
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}

export function BrandLockup({ href = '/dashboard' }: { href?: string }) {
  return (
    <Link href={href} prefetch={false} className="flex items-center gap-2.5">
      <BrandMark size={32} />
      <span className="text-[15px] font-semibold tracking-tight text-white">
        LosPerris <span className="text-[var(--lp-accent)]">Help</span>
      </span>
    </Link>
  );
}
