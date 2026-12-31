import { marks } from "@/engine/marks";
import { pieces } from "@/engine/tell";
import { changes } from "@/engine/sheet";
export const Marked = ({ text }: { text: string }) => <>{pieces(text, marks(text)).map((p, i) => (p.what ? <span key={i} className={`m-${p.what}`}>{p.text}</span> : p.text))}</>;
export const Changed = ({ was, now }: { was: string; now: string }) => <>{changes(was, now).map((p, i) => (p.new ? <mark key={i} className="new-word">{p.text}</mark> : p.text))}</>;
