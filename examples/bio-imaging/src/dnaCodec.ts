import type { CodonTranslation, DnaBase, MutationKind, MutationPresetSpec, PointMutationReport } from './bioTypes.ts';

/** Clean-room 24-base (8-codon) synthetic coding sequence: Met-Gly-Tyr-Leu-Lys-Asp-Phe-STOP. */
export const DEFAULT_REFERENCE_DNA = 'ATGGGCTACCTGAAGGACTTCTAA';

/** Curated 1-click point-mutation presets demonstrating Silent, Missense, and Nonsense outcomes. */
export const MUTATION_PRESETS: ReadonlyArray<MutationPresetSpec> = Object.freeze([
  { id: 'silent', label: 'Silent (C6→T: Tyr→Tyr)', baseIndex: 8, nextBase: 'T', expectedKind: 'silent' },
  { id: 'missense', label: 'Missense (G4→A: Gly→Asp)', baseIndex: 4, nextBase: 'A', expectedKind: 'missense' },
  { id: 'nonsense', label: 'Nonsense (C9→A: Tyr→STOP)', baseIndex: 8, nextBase: 'A', expectedKind: 'nonsense' },
  { id: 'reset', label: 'Reset Wild-Type', baseIndex: 8, nextBase: 'C', expectedKind: 'none' },
]);

/** Complete 64-codon Standard Genetic Code table mapping RNA triplets to amino acid codes and names. */
export const CODON_TABLE: Readonly<Record<string, { readonly code: string; readonly name: string }>> = Object.freeze({
  UUU: { code: 'Phe', name: 'Phenylalanine' }, UUC: { code: 'Phe', name: 'Phenylalanine' },
  UUA: { code: 'Leu', name: 'Leucine' }, UUG: { code: 'Leu', name: 'Leucine' },
  CUU: { code: 'Leu', name: 'Leucine' }, CUC: { code: 'Leu', name: 'Leucine' },
  CUA: { code: 'Leu', name: 'Leucine' }, CUG: { code: 'Leu', name: 'Leucine' },
  AUU: { code: 'Ile', name: 'Isoleucine' }, AUC: { code: 'Ile', name: 'Isoleucine' },
  AUA: { code: 'Ile', name: 'Isoleucine' }, AUG: { code: 'Met', name: 'Methionine (Start)' },
  GUU: { code: 'Val', name: 'Valine' }, GUC: { code: 'Val', name: 'Valine' },
  GUA: { code: 'Val', name: 'Valine' }, GUG: { code: 'Val', name: 'Valine' },
  UCU: { code: 'Ser', name: 'Serine' }, UCC: { code: 'Ser', name: 'Serine' },
  UCA: { code: 'Ser', name: 'Serine' }, UCG: { code: 'Ser', name: 'Serine' },
  CCU: { code: 'Pro', name: 'Proline' }, CCC: { code: 'Pro', name: 'Proline' },
  CCA: { code: 'Pro', name: 'Proline' }, CCG: { code: 'Pro', name: 'Proline' },
  ACU: { code: 'Thr', name: 'Threonine' }, ACC: { code: 'Thr', name: 'Threonine' },
  ACA: { code: 'Thr', name: 'Threonine' }, ACG: { code: 'Thr', name: 'Threonine' },
  GCU: { code: 'Ala', name: 'Alanine' }, GCC: { code: 'Ala', name: 'Alanine' },
  GCA: { code: 'Ala', name: 'Alanine' }, GCG: { code: 'Ala', name: 'Alanine' },
  UAU: { code: 'Tyr', name: 'Tyrosine' }, UAC: { code: 'Tyr', name: 'Tyrosine' },
  UAA: { code: 'STOP', name: 'Ochre Stop' }, UAG: { code: 'STOP', name: 'Amber Stop' },
  CAU: { code: 'His', name: 'Histidine' }, CAC: { code: 'His', name: 'Histidine' },
  CAA: { code: 'Gln', name: 'Glutamine' }, CAG: { code: 'Gln', name: 'Glutamine' },
  AAU: { code: 'Asn', name: 'Asparagine' }, AAC: { code: 'Asn', name: 'Asparagine' },
  AAA: { code: 'Lys', name: 'Lysine' }, AAG: { code: 'Lys', name: 'Lysine' },
  GAU: { code: 'Asp', name: 'Aspartate' }, GAC: { code: 'Asp', name: 'Aspartate' },
  GAA: { code: 'Glu', name: 'Glutamate' }, GAG: { code: 'Glu', name: 'Glutamate' },
  UGU: { code: 'Cys', name: 'Cysteine' }, UGC: { code: 'Cys', name: 'Cysteine' },
  UGA: { code: 'STOP', name: 'Opal Stop' }, UGG: { code: 'Trp', name: 'Tryptophan' },
  CGU: { code: 'Arg', name: 'Arginine' }, CGC: { code: 'Arg', name: 'Arginine' },
  CGA: { code: 'Arg', name: 'Arginine' }, CGG: { code: 'Arg', name: 'Arginine' },
  AGU: { code: 'Ser', name: 'Serine' }, AGC: { code: 'Ser', name: 'Serine' },
  AGA: { code: 'Arg', name: 'Arginine' }, AGG: { code: 'Arg', name: 'Arginine' },
  GGU: { code: 'Gly', name: 'Glycine' }, GGC: { code: 'Gly', name: 'Glycine' },
  GGA: { code: 'Gly', name: 'Glycine' }, GGG: { code: 'Gly', name: 'Glycine' },
});

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

const BASE_DECODE: readonly DnaBase[] = ['A', 'C', 'G', 'T'];

/** Maps a single DNA base to its 2-bit Shannon-optimal code (`A=0, C=1, G=2, T=3`). */
export function baseToTwoBits(ch: number): number {
  if (ch === 65 || ch === 97) return 0;
  if (ch === 67 || ch === 99) return 1;
  if (ch === 71 || ch === 103) return 2;
  if (ch === 84 || ch === 116) return 3;
  throw new Error(`Invalid DNA base character code: ${ch}`);
}

/** Losslessly encodes a DNA string into 2-bit packed bytes (4 bases/byte = exact 4.00x reduction). */
export function encodeDna2Bit(seq: string): Uint8Array {
  const byteLen = Math.ceil(seq.length / 4);
  const out = new Uint8Array(byteLen);

  for (let i = 0; i < seq.length; i += 1) {
    const bits = baseToTwoBits(seq.charCodeAt(i));
    const byteIdx = i >>> 2;
    const shift = 6 - ((i & 3) << 1);
    out[byteIdx] = (out[byteIdx] ?? 0) | (bits << shift);
  }

  return out;
}

/** Losslessly decodes 2-bit packed bytes back into a canonical uppercase DNA string of exact `length`. */
export function decodeDna2Bit(bytes: Uint8Array, length: number): string {
  const chars = new Array<string>(length);

  for (let i = 0; i < length; i += 1) {
    const byteVal = bytes[i >>> 2] ?? 0;
    const shift = 6 - ((i & 3) << 1);
    chars[i] = BASE_DECODE[(byteVal >>> shift) & 3] ?? 'A';
  }

  return chars.join('');
}

/** Computes an unsigned IEEE 802.3 CRC-32 integrity checksum over packed binary bytes. */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    const idx = (crc ^ (bytes[i] ?? 0)) & 0xff;
    crc = (CRC32_TABLE[idx] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Transcribes a DNA coding strand into messenger RNA (`T` -> `U`). */
export function transcribeToMrna(dna: string): string {
  return dna.toUpperCase().replace(/T/g, 'U');
}

/** Translates an mRNA sequence into codon-by-codon amino acid records using all 64 codons. */
export function translateMrna(mrna: string): ReadonlyArray<CodonTranslation> {
  const clean = mrna.toUpperCase();
  const count = Math.floor(clean.length / 3);
  const out: CodonTranslation[] = [];

  for (let i = 0; i < count; i += 1) {
    const rnaCodon = clean.slice(i * 3, i * 3 + 3);
    const dnaCodon = rnaCodon.replace(/U/g, 'T');
    const entry = CODON_TABLE[rnaCodon] ?? { code: '???', name: 'Unknown' };
    out.push({
      index: i, dnaCodon, rnaCodon, aminoCode: entry.code, aminoName: entry.name,
      isStop: entry.code === 'STOP',
    });
  }

  return out;
}

/** Applies a single-base point mutation and classifies it as None, Silent, Missense, or Nonsense. */
export function applyPointMutation(
  referenceDna: string,
  baseIndex: number,
  nextBase: DnaBase,
): PointMutationReport {
  const safeIdx = Math.max(0, Math.min(referenceDna.length - 1, baseIndex));
  const originalBase = (referenceDna[safeIdx] as DnaBase) ?? 'A';
  const mutatedDna = `${referenceDna.slice(0, safeIdx)}${nextBase}${referenceDna.slice(safeIdx + 1)}`;

  const origChain = translateMrna(transcribeToMrna(referenceDna));
  const mutChain = translateMrna(transcribeToMrna(mutatedDna));
  const codonIndex = Math.floor(safeIdx / 3);
  const originalCodon = origChain[codonIndex]!;
  const mutatedCodon = mutChain[codonIndex]!;

  let kind: MutationKind = 'none';
  let explanation = `Wild-type intact: codon #${codonIndex + 1} (${originalCodon.rnaCodon}) still codes for ${originalCodon.aminoName}.`;
  if (originalBase !== nextBase) {
    if (mutatedCodon.isStop && !originalCodon.isStop) {
      kind = 'nonsense';
      explanation = `Nonsense mutation: ${originalCodon.rnaCodon} (${originalCodon.aminoCode}) became ${mutatedCodon.rnaCodon} (STOP), truncating the protein early.`;
    } else if (mutatedCodon.aminoCode === originalCodon.aminoCode) {
      kind = 'silent';
      explanation = `Silent mutation: 3rd-base wobble changed ${originalCodon.rnaCodon} → ${mutatedCodon.rnaCodon}, yet both code for ${mutatedCodon.aminoName}.`;
    } else {
      kind = 'missense';
      explanation = `Missense mutation: ${originalCodon.rnaCodon} (${originalCodon.aminoName}) changed to ${mutatedCodon.rnaCodon} (${mutatedCodon.aminoName}), altering the protein chain.`;
    }
  }

  const packedBytes = encodeDna2Bit(mutatedDna);
  const crc32Hex = crc32(packedBytes).toString(16).padStart(8, '0').toUpperCase();

  return {
    baseIndex: safeIdx, codonIndex, originalBase, mutatedBase: nextBase,
    referenceDna, mutatedDna, originalCodon, mutatedCodon, kind, explanation, packedBytes, crc32Hex,
  };
}
