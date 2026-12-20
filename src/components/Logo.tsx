import { file } from "@/lib/site";

const mask = { aspectRatio: "677 / 95", mask: `url(${file("/brand/salvia-wordmark.png")}) center / 100% 100% no-repeat` };

export function Logo({ big = false }: { big?: boolean }) {
  return (
    <a href="#top" aria-label="Salvia, back to top" className="flex items-center gap-3">
      <img src={file("/brand/salvia-mark.png")} alt="" width={913} height={830} className={`${big ? "h-14" : "h-8"} w-auto`} />
      <span aria-hidden="true" className={`block bg-current ${big ? "h-5" : "h-3"}`} style={mask} />
    </a>
  );
}
