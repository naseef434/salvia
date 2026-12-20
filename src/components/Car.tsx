/** Our car from above, pointing right. Drawn in a 120 by 56 box around its centre. */
export function CarShape({ body = "#c8a96b" }: { body?: string }) {
  return (
    <g>
      <rect x={-60} y={-28} width={120} height={56} rx={20} fill={body} />
      <path d="M22-21c8 5 10 13 10 21s-2 16-10 21l-13-3c4-12 4-24 0-36z" fill="#121212" />
      <path d="M-34-19c-5 6-6 12-6 19s1 13 6 19l11-3c-3-11-3-21 0-32z" fill="#121212" />
      <path d="M-20-23.5h24l3 4.5h-26zM-20 23.5h24l3-4.5h-26z" fill="#121212" />
      <rect x={54} y={-22} width={5} height={11} rx={2.5} fill="#fff" /><rect x={54} y={11} width={5} height={11} rx={2.5} fill="#fff" />
      <path d="M12-27l4-6h5l-2 7zM12 27l4 6h5l-2-7z" fill={body} />
    </g>
  );
}
