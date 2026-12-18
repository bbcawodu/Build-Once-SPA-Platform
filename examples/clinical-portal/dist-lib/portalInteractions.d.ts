/** Monochrome 1.75px-stroke SVG icons for Clinical Portal chrome (zero emojis). */
export declare const PORTAL_ICONS: Readonly<Record<string, string>>;
/** Mutable slider state shared between portalApp and the Private AWS cost calculator. */
export interface PortalCalcState {
    calcTenants: number;
    calcSeats: number;
}
/** Binds roving ArrowLeft/ArrowRight/Home/End keyboard navigation to all `[role="tablist"]` containers. */
export declare function bindRovingTablists(rootEl: HTMLElement, onFocusRestoreSelector: (selector: string) => void): void;
/** Wires the mobile navigation drawer with Escape close and deterministic trigger focus restoration. */
export declare function bindMobileDrawer(rootEl: HTMLElement): () => void;
/** Wires the Private AWS vs. Enterprise PaaS cost calculator range sliders. */
export declare function bindPortalCalculator(rootEl: HTMLElement, state: PortalCalcState): void;
