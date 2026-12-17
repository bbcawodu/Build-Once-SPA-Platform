/** Formal expansion and plain-English explanation for a defense/cloud domain term. */
export interface MissionGlossaryTerm {
    term: string;
    formalExpansion: string;
    plainLanguage: string;
}
/** Authoritative defense, GovCloud, and flight-test terminology paired with plain-English meanings. */
export declare const MISSION_GLOSSARY_TERMS: ReadonlyArray<MissionGlossaryTerm>;
/** Renders a compact collapsible formal + plain-English glossary panel for cold readers. */
export declare function renderMissionGlossaryHtml(): string;
