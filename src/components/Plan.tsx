"use client";
import { useState, type FormEvent } from "react";
import { planDays } from "@/lib/places";
import { site } from "@/lib/site";
import { togglePlace, usePicked } from "@/lib/trip";

const PHONE = /^\+?[\d\s().-]{7,20}$/, EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Field = "name" | "contact" | "arrive" | "nights";
const input = "mt-1.5 block h-13 w-full rounded-none border-0 border-b-2 border-line bg-transparent text-xl font-normal outline-none! transition-colors focus:border-ink aria-invalid:border-ink";
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

export function Plan() {
  const picked = usePicked(), days = planDays(picked);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed" | "preview">("idle");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const name = data.name.trim(), contact = data.contact.trim(), nights = Number(data.nights), next: typeof errors = {};
    if (!name) next.name = "Please tell us your name.";
    if (!contact) next.contact = "Please give a phone number or email so we can reply.";
    else if (!EMAIL.test(contact) && !PHONE.test(contact)) next.contact = "That doesn't look like a phone number or email.";
    if (data.arrive && data.arrive < today()) next.arrive = "That date has already passed.";
    if (!Number.isInteger(nights) || nights < 1 || nights > 60) next.nights = "Choose between 1 and 60 nights.";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) { setStatus("idle"); (form.elements.namedItem(first) as HTMLElement).focus(); return; }
    if (!site.endpoint) return setStatus("preview");
    setStatus("sending");
    try {
      const body = { ...data, car: data.car === "on", places: picked.map((p) => p.name), plan: days.map((d) => [d.title, ...d.stops.map((s) => s.name), ...d.eat.map((s) => s.name)]) };
      const res = await fetch(site.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("sent"); form.reset();
    } catch { setStatus("failed"); }
  }

  const bad = (k: Field) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `err-${k}` : undefined });
  const note = (k: Field) => errors[k] && <span id={`err-${k}`} className="mt-1.5 block text-base font-semibold">{errors[k]}</span>;
  const label = "block text-base font-medium";
  return (
    <section id="plan" className="bg-ink text-white">
      <div className="edge grid gap-12 py-20 md:py-32 lg:grid-cols-[5fr_6fr] lg:gap-20">
        <div>
          <h2 className="display">Tell us when you&apos;re coming</h2>
          <p className="mt-7 max-w-[36ch] text-xl leading-snug">We have the rooms and the cars, and we know the city. Send your dates and we&apos;ll come back with a plan for each day.</p>
          {site.whatsapp && <a href={`https://wa.me/${site.whatsapp}`} className="pill mt-8 border border-white/70 hover:bg-white hover:text-ink">Message us on WhatsApp</a>}
        </div>
        {status === "sent" ? (
          <div role="status" className="bg-white p-7 text-ink md:p-12"><h3 className="text-4xl font-semibold tracking-[-0.03em]">We have your dates</h3><p className="mt-3 text-xl">We&apos;ll reply with your room and your days.</p></div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-7 bg-white p-6 text-ink sm:grid-cols-2 md:p-12" aria-label="Plan my trip">
            <label className={label}>Your name<input name="name" autoComplete="name" className={input} {...bad("name")} />{note("name")}</label>
            <label className={label}>Phone or email<input name="contact" className={input} {...bad("contact")} />{note("contact")}</label>
            <label className={label}>Arriving on<input name="arrive" type="date" className={input} {...bad("arrive")} />{note("arrive")}</label>
            <div className="grid grid-cols-2 gap-5">
              <label className={label}>Nights<input name="nights" type="number" inputMode="numeric" min={1} max={60} defaultValue={Math.max(2, days.length)} key={Math.max(2, days.length)} className={input} {...bad("nights")} />{note("nights")}</label>
              <label className={label}>Guests<select name="guests" defaultValue="2" className={input}>{["1", "2", "3", "4", "5", "6 or more"].map((g) => <option key={g}>{g}</option>)}</select></label>
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-lg sm:col-span-2"><input name="car" type="checkbox" defaultChecked className="size-6 accent-ink" />We&apos;d like a car each day</label>
            {picked.length > 0 && (
              <fieldset className="sm:col-span-2"><legend className="text-base font-medium">You want to see</legend>
                <div className="mt-3 flex flex-wrap gap-2">{picked.map((p) => <button key={p.id} type="button" onClick={() => togglePlace(p.id)} aria-label={`Remove ${p.name}`} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 pt-0.5 hover:border-ink">{p.name}<svg viewBox="0 0 24 24" className="size-4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>)}</div>
              </fieldset>
            )}
            <label className={`${label} sm:col-span-2`}>Anything else? <span className="font-normal text-soft">(optional)</span><textarea name="message" rows={2} maxLength={2000} className={`${input} h-auto! py-3`} /></label>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <div className="sm:col-span-2">
              <button type="submit" disabled={status === "sending"} className="pill bg-ink text-white hover:bg-gold hover:text-ink disabled:cursor-wait disabled:opacity-60">{status === "sending" ? "Sending…" : "Plan my trip"}</button>
              {status === "failed" && <p role="alert" className="mt-4 font-semibold">That didn&apos;t send. Check your connection and try again.</p>}
              {status === "preview" && <p role="alert" className="mt-4 max-w-[46ch] border-l-4 border-gold pl-4">Everything is filled in correctly, but this is a preview, so nothing was sent.</p>}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
