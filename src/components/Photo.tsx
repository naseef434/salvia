import { photos } from "@/lib/photos";
import { file } from "@/lib/site";

/** Responsive image from the generated manifest. `className` styles the img itself. */
export function Photo({ name, sizes, className = "", alt, eager = false }: { name: string; sizes: string; className?: string; alt?: string; eager?: boolean }) {
  const p = photos[name];
  if (!p) throw new Error(`No photo called "${name}". Add it to ./photos and run npm run photos.`);
  return (
    <img src={file(`/photos/${name}-${p.widths[p.widths.length - 1]}.webp`)} srcSet={p.widths.map((w) => `${file(`/photos/${name}-${w}.webp`)} ${w}w`).join(", ")} sizes={sizes}
      width={p.w} height={p.h} alt={alt ?? p.alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={className} />
  );
}
