import { CarShape } from "./Car";
import { Photo } from "./Photo";

const inline = "mx-[0.1em] inline-block h-[0.95em] overflow-hidden rounded-full align-[-0.14em]";
const Pic = ({ name, w }: { name: string; w: string }) => <span aria-hidden="true" className={inline} style={{ width: w }}><Photo name={name} alt="" sizes="10rem" className="size-full object-cover" /></span>;

export function PromiseLine() {
  return (
    <section className="edge py-12 md:py-16">
      <p className="text-center text-[clamp(1.4rem,2.15vw,2.4rem)] leading-[1.35] font-semibold tracking-[-0.025em] text-balance">
        Sleep in our rooms <Pic name="room-2" w="1.9em" />, ride in our cars{" "}
        <span aria-hidden="true" className={`${inline} bg-ink`} style={{ width: "2em" }}><svg viewBox="-95 -37 190 74" className="size-full"><path d="M-95 0H95" stroke="#fff" strokeWidth="4" strokeDasharray="16 14" /><CarShape /></svg></span>{" "}
        and see Hyderabad <Pic name="charminar" w="1.7em" /> the way we know it.
      </p>
    </section>
  );
}
