/** Monochrome 1.75px-stroke SVG icons for Defense FMV Console chrome (zero emojis). */
export declare const MISSION_ICONS: Readonly<Record<string, string>>;
/** Binds roving ArrowLeft/ArrowRight/Home/End keyboard navigation to all Mission Console tablists. */
export declare function bindMissionRovingTablists(rootEl: HTMLElement, onFocusRestoreSelector: (selector: string) => void): void;
/** Wires the mobile navigation drawer and glossary Escape handling with focus restoration. */
export declare function bindMissionDrawerAndEscape(rootEl: HTMLElement): () => void;
