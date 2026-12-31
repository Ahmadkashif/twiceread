import qrcode from "qrcode-generator";
/** The code for a link, as one path with a quiet edge. Made here, so no address goes to another service. */
export function qr(text: string): { size: number; path: string } {
  const q = qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(); let path = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) path += `M${x + 4} ${y + 4}h1v1h-1z`;
  return { size: n + 8, path };
}
