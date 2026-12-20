import { photos } from "@/lib/photos";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

const credited = Object.values(photos).flatMap((p) => p.credit ?? []);

export function Footer() {
  return (
    <footer className="edge pt-16 pb-8">
      <div className="flex flex-col justify-between gap-12 md:flex-row md:items-end">
        <div><Logo big /><p className="mt-5 text-xl">Stay in Hyderabad. See it with us.</p>
          {(site.phone || site.email || site.address) && <p className="mt-3 text-soft">{[site.address, site.phone, site.email].filter(Boolean).join(", ")}</p>}
        </div>
        {/* The city's name as its road signs carry it: Telugu, Urdu, English. */}
        <p aria-hidden="true" className="flex flex-wrap items-center gap-x-7 gap-y-2 text-4xl font-semibold md:text-5xl"><span lang="te">హైదరాబాద్</span><span lang="ur" dir="rtl" className="font-urdu text-[0.8em] leading-[2.4] font-normal">حیدرآباد</span><span>Hyderabad</span></p>
      </div>
      <div className="mt-12 flex flex-col gap-4 border-t border-line pt-6 text-base text-soft md:flex-row md:items-start md:justify-between">
        <p>© {new Date().getFullYear()} Salvia, Hyderabad</p>
        {credited.length > 0 && (
          <details className="max-w-3xl"><summary className="cursor-pointer underline underline-offset-4">Photo credits</summary>
            <ul className="mt-3 grid gap-1">{credited.map((p) => <li key={p.page}><a href={p.page} className="underline underline-offset-4">{p.title}</a> by {p.by}, {p.licenceUrl ? <a href={p.licenceUrl} className="underline underline-offset-4">{p.licence}</a> : p.licence}. Cropped and resized.</li>)}</ul>
          </details>
        )}
      </div>
    </footer>
  );
}
