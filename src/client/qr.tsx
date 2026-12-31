import { qr } from "@/product/qr";
export function Qr({ url, label }: { url: string; label: string }) { const q = qr(url); return <svg viewBox={`0 0 ${q.size} ${q.size}`} role="img" aria-label={label} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${q.size}v${q.size}H0z`} /><path fill="#000" d={q.path} /></svg>; }
