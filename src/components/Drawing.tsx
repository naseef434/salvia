import type { ReactNode } from "react";

// Flat landmark drawings in the site's three colours, each in a 300 by 200 box standing on y = 200.
// Ink follows currentColor and openings follow --cut, so they flip with the background at night.
const CUT = "var(--cut, #fff)", GOLD = "var(--accent, #c8a96b)";
const arch = (x: number, y: number, w: number, h: number) => `M${x - w / 2} ${y}V${y - h * 0.55}Q${x - w / 2} ${y - h * 0.82} ${x} ${y - h}Q${x + w / 2} ${y - h * 0.82} ${x + w / 2} ${y - h * 0.55}V${y}Z`;
const dome = (x: number, y: number, w: number, h: number) => `M${x - w * 0.42} ${y}C${x - w * 0.64} ${y - h * 0.42} ${x - w * 0.34} ${y - h * 0.8} ${x} ${y - h}C${x + w * 0.34} ${y - h * 0.8} ${x + w * 0.64} ${y - h * 0.42} ${x + w * 0.42} ${y}Z`;
const Arches = ({ xs, y, w, h, fill = CUT }: { xs: number[]; y: number; w: number; h: number; fill?: string }) => <path d={xs.map((x) => arch(x, y, w, h)).join("")} fill={fill} />;
const spread = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

function Minaret({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <path d={`M${x - w / 2} ${y}L${x - w * 0.4} ${y - h}H${x + w * 0.4}L${x + w / 2} ${y}Z`} />
      {[0.5, 0.74, 0.97].map((k) => <path key={k} d={`M${x - w * 0.82} ${y - h * k}H${x + w * 0.82}L${x + w * 0.5} ${y - h * k + w * 0.5}H${x - w * 0.5}Z`} />)}
      <path d={dome(x, y - h, w * 1.05, w * 1.35)} /><path d={`M${x} ${y - h - w * 1.1}v${-w * 0.9}`} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  );
}

const drawings = {
  charminar: (
    <g>
      <rect x={88} y={84} width={124} height={116} /><rect x={82} y={78} width={136} height={7} /><rect x={82} y={104} width={136} height={4} fill={CUT} opacity={0.5} />
      <Arches xs={spread(108, 192, 7)} y={101} w={8} h={13} /><Arches xs={[150]} y={200} w={58} h={78} /><path d={arch(150, 200, 70, 90)} fill="none" stroke={CUT} strokeWidth={2} />
      <Minaret x={88} y={200} w={17} h={162} /><Minaret x={212} y={200} w={17} h={162} />
      <path d="M141 78q9-14 18 0z" /><circle cx={150} cy={115} r={4} fill={GOLD} />
    </g>
  ),
  golconda: (
    <g>
      <path d="M0 200 22 168l30-10 14-26 34-14 20-26 46-8 26 18 22 30 34 12 20 30 32 26z" />
      <path d="M112 86V58h8v-6h9v6h9v-6h9v6h9v-6h9v6h8v28z" /><Arches xs={[126, 142, 158]} y={84} w={10} h={17} />
      <path d="M30 166v-20h9v-6h9v6h9v-6h9v6h9v-6h9v6h9v-6h9v6h10v26z" stroke={CUT} strokeWidth={2} />
      <path d="M176 152v-22h9v-6h9v6h9v-6h9v6h9v-6h9v6h9v-6h9v6h11v30z" stroke={CUT} strokeWidth={2} />
      <path d="M60 200v-30h9v-6h9v6h9v-6h9v6h9v-6h9v6h9v-6h9v6h9v-6h9v6h9v-6h9v6h9v-6h9v6h9v-6h9v6h9v-6h9v6h9v30z" stroke={CUT} strokeWidth={2} />
      <Arches xs={[132]} y={200} w={22} h={26} fill={GOLD} /><Arches xs={[46, 62, 78, 196, 212, 228]} y={164} w={6} h={10} />
    </g>
  ),
  tombs: (
    <g>
      <rect x={62} y={146} width={176} height={54} /><rect x={56} y={140} width={188} height={7} /><rect x={94} y={104} width={112} height={37} /><rect x={88} y={99} width={124} height={6} />
      <path d={dome(150, 100, 112, 82)} /><path d="M150 20V4" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
      <Arches xs={spread(80, 220, 7)} y={200} w={14} h={36} /><Arches xs={spread(108, 192, 5)} y={138} w={9} h={20} />
      {[62, 238].map((x) => <Minaret key={x} x={x} y={142} w={7} h={26} />)}{[94, 206].map((x) => <Minaret key={x} x={x} y={101} w={6} h={18} />)}
      <path d="M100 92h100" stroke={CUT} strokeWidth={2} />
    </g>
  ),
  chowmahalla: (
    <g>
      <rect x={24} y={120} width={252} height={80} /><rect x={18} y={113} width={264} height={8} /><rect x={108} y={78} width={84} height={122} /><rect x={102} y={72} width={96} height={7} />
      {[46, 254].map((x) => <g key={x}><rect x={x - 17} y={84} width={34} height={30} /><Arches xs={[x - 8, x + 8]} y={113} w={10} h={20} /><path d={dome(x, 85, 38, 28)} /><path d={`M${x} 58v-9`} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" /></g>)}
      <path d={dome(150, 73, 50, 38)} /><path d="M150 36V22" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
      <Arches xs={[...spread(42, 92, 3), ...spread(208, 258, 3)]} y={200} w={18} h={56} /><Arches xs={[150]} y={200} w={60} h={104} />
      <g stroke={GOLD} strokeWidth={2.5} fill="none" strokeLinecap="round"><path d="M150 98v26M132 132q18 14 36 0M138 142q12 9 24 0M150 124l-18 8M150 124l18 8M150 124v28" /></g>
      <g fill={GOLD}>{[132, 141, 150, 159, 168].map((x, i) => <circle key={x} cx={x} cy={[128, 133, 154, 133, 128][i]} r={3.2} />)}</g>
    </g>
  ),
  lake: (
    <g>
      <circle cx={150} cy={45} r={11} /><path d="M143 36a7 7 0 0 1 14 0z" /><path d="M145 54h10v8h-10z" />
      <path d="M145 60c-13 3-20 9-21 21l-4 69c0 4 2 6 5 6h50c3 0 5-2 5-6l-4-69c-1-12-8-18-21-21z" />
      <path d="M166 70c10 3 14 10 13 18l-9 10" stroke="currentColor" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M178 88l2-20" stroke="currentColor" strokeWidth={7} strokeLinecap="round" />
      <path d="M133 72c14 14 26 34 32 58M130 94c12 12 22 30 26 56" stroke={CUT} strokeWidth={2} fill="none" strokeLinecap="round" />
      <rect x={112} y={156} width={76} height={11} /><rect x={102} y={169} width={96} height={13} /><rect x={90} y={184} width={120} height={8} />
      <g stroke={GOLD} strokeWidth={4} strokeLinecap="round"><path d="M28 197h70M112 197h92M220 197h52M60 186h18M226 186h30" /></g>
    </g>
  ),
  biryani: (
    <g>
      <path d="M62 108h176c4 48-18 88-56 92h-64c-38-4-60-44-56-92z" /><rect x={50} y={96} width={200} height={14} rx={7} /><path d="M50 124c-18-2-22 22-4 24M250 124c18-2 22 22 4 24" stroke="currentColor" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M78 94c6-24 30-30 42-24 8-16 40-18 50-2 18-8 44 4 50 26z" fill={GOLD} /><path d="M98 84l14-6M124 76l12 6M150 70l-4 12M170 80l14-4M192 84l10 6M116 90l12-4M160 90l12 2" stroke="#121212" strokeWidth={3} strokeLinecap="round" />
      <path d="M112 52c-10-12 10-18 0-32M150 44c-10-14 10-20 0-38M188 52c-10-12 10-18 0-32" stroke="currentColor" strokeWidth={5} fill="none" strokeLinecap="round" /><path d="M76 134h148" stroke={CUT} strokeWidth={3} />
    </g>
  ),
  laad: (
    <g fill="none">
      {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={108} cy={184 - i * 15} rx={58} ry={15} stroke={i % 2 ? GOLD : "currentColor"} strokeWidth={8} />)}
      {[0, 1, 2].map((i) => <circle key={i} cx={200 + i * 14} cy={146 - i * 4} r={46} stroke={i === 1 ? GOLD : "currentColor"} strokeWidth={8} />)}
    </g>
  ),
  chai: (
    <g>
      <path d="M104 72h84l-9 112c-1 8-6 12-14 12h-38c-8 0-13-4-14-12z" fill="none" stroke="currentColor" strokeWidth={7} strokeLinejoin="round" /><path d="M110 96h72l-7 86c0 5-3 8-8 8h-42c-5 0-8-3-8-8z" fill={GOLD} /><path d="M126 112v60M146 112v60M166 112v60" stroke="currentColor" strokeWidth={4} strokeLinecap="round" opacity={0.35} />
      <path d="M134 56c-8-10 8-16 0-28M158 56c-8-10 8-16 0-28" stroke="currentColor" strokeWidth={5} fill="none" strokeLinecap="round" /><circle cx={232} cy={172} r={28} /><circle cx={232} cy={172} r={19} fill="none" stroke={CUT} strokeWidth={2.5} strokeDasharray="3 6" />
    </g>
  ),
  birla: (
    <g>
      <path d="M0 200c30-22 60-30 90-32h130c34 4 56 14 80 32z" /><path d="M122 168c-2-56 8-100 30-134 22 34 32 78 30 134z" stroke={CUT} strokeWidth={2} /><path d="M152 30V12" stroke={GOLD} strokeWidth={3} strokeLinecap="round" /><path d="M152 12l16 5-16 6z" fill={GOLD} />
      <path d="M84 168c-1-30 6-54 18-72 12 18 19 42 18 72zM184 168c-1-30 6-54 18-72 12 18 19 42 18 72z" stroke={CUT} strokeWidth={2} /><path d="M132 130h40M130 108h44M134 88h36M140 68h24" stroke={CUT} strokeWidth={2.5} />
      <Arches xs={[152]} y={168} w={18} h={28} fill={GOLD} /><Arches xs={[102, 202]} y={168} w={11} h={18} /><path d="M132 200l8-30h24l8 30M136 190h32M138 180h28" stroke={CUT} strokeWidth={2.5} fill="none" />
    </g>
  ),
} satisfies Record<string, ReactNode>;
export type DrawingName = keyof typeof drawings;

export function Drawing({ name, label, className = "" }: { name: DrawingName; label?: string; className?: string }) {
  return <svg viewBox="0 0 300 200" fill="currentColor" className={className} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>{drawings[name]}</svg>;
}
