/** Two sheets printed over each other: the first reader, the second reader, and the tick where they meet. Same drawing as brand/symbol.svg. */
export const Mark = () => <><path d="M3 3h19l6 6v22H3z" fill="var(--first)" /><path d="M12 9h19l6 6v22H12z" fill="var(--second)" /><path d="M12 9h16v22H12z" fill="var(--ink)" /><path d="m15.5 20.6 3.6 3.8 6-8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>;
export const Logo = () => <span className="lockup"><svg viewBox="0 0 40 40" aria-hidden="true"><Mark /></svg><span>Twiceread</span></span>;
