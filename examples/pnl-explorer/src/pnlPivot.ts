import {
  ASSET_CLASS_LIST,
  REGION_LIST,
  type ColumnarPnlStore,
  type HierarchyDeskSummary,
  type PnlFilterState,
} from './pnlTypes.ts';

/** Aggregates Region -> Asset Class -> Desk pivot rollup metrics directly from the columnar TypedArray store. */
export function buildHierarchyPivot(store: ColumnarPnlStore): ReadonlyArray<HierarchyDeskSummary> {
  const deskCount = store.desks.length;
  const counts = new Int32Array(deskCount);
  const pnlSums = new Float64Array(deskCount);
  const notionalSums = new Float64Array(deskCount);
  const brierSums = new Float64Array(deskCount);

  const { length, deskCode, pnlUsd, notionalM, forecastProb, realized } = store;

  for (let i = 0; i < length; i += 1) {
    const d = deskCode[i]!;
    const diff = forecastProb[i]! - realized[i]!;
    counts[d] = counts[d]! + 1;
    pnlSums[d] = pnlSums[d]! + pnlUsd[i]!;
    notionalSums[d] = notionalSums[d]! + notionalM[i]!;
    brierSums[d] = brierSums[d]! + diff * diff;
  }

  return store.desks.map((desk) => {
    const count = counts[desk.code] ?? 0;
    return {
      desk,
      count,
      pnlUsd: pnlSums[desk.code] ?? 0,
      notionalM: notionalSums[desk.code] ?? 0,
      brierScore: count > 0 ? (brierSums[desk.code] ?? 0) / count : 0,
    };
  });
}

/** Filters and sorts row indices into a compact Int32Array without allocating 50,000 JS row objects. */
export function buildFilteredSortedIndices(store: ColumnarPnlStore, filter: PnlFilterState): Int32Array {
  const regCode = filter.region !== 'ALL' ? REGION_LIST.indexOf(filter.region) : -1;
  const assetCode = filter.assetClass !== 'ALL' ? ASSET_CLASS_LIST.indexOf(filter.assetClass) : -1;
  const deskCode = filter.desk !== 'ALL' ? store.desks.findIndex((d) => d.name === filter.desk) : -1;
  const query = filter.searchQuery.trim().toLowerCase();

  let deskMask = 0xffff;
  let numericQuery = false;
  if (query) {
    numericQuery = /^\d+$/.test(query);
    if (!numericQuery) {
      deskMask = 0;
      for (const d of store.desks) {
        if (`${d.region} ${d.assetClass} ${d.name}`.toLowerCase().includes(query)) deskMask |= 1 << d.code;
      }
    }
  }

  const scratch = new Int32Array(store.length);
  let count = 0;
  const { regionCode, assetCode: aArr, deskCode: dArr, tickId } = store;

  for (let i = 0; i < store.length; i += 1) {
    if (regCode >= 0 && regionCode[i]! !== regCode) continue;
    if (assetCode >= 0 && aArr[i]! !== assetCode) continue;

    const d = dArr[i]!;
    if (deskCode >= 0 && d !== deskCode) continue;

    if (query) {
      if (numericQuery) {
        if (!String(tickId[i]!).includes(query)) continue;
      } else if ((deskMask & (1 << d)) === 0) {
        continue;
      }
    }

    scratch[count] = i;
    count += 1;
  }

  const indices = scratch.subarray(0, count);
  if (count <= 1 || (filter.sortKey === 'tickId' && filter.sortDir === 'asc')) {
    return indices;
  }

  const dir = filter.sortDir === 'asc' ? 1 : -1;
  const copy = new Int32Array(indices);
  const { minuteSlot, notionalM, pnlUsd, forecastProb, realized } = store;

  copy.sort((a, b) => {
    let cmp = 0;
    switch (filter.sortKey) {
      case 'tickId': cmp = tickId[a]! - tickId[b]!; break;
      case 'region': cmp = regionCode[a]! - regionCode[b]!; break;
      case 'assetClass': cmp = aArr[a]! - aArr[b]!; break;
      case 'desk': cmp = dArr[a]! - dArr[b]!; break;
      case 'minuteSlot': cmp = minuteSlot[a]! - minuteSlot[b]!; break;
      case 'notionalM': cmp = notionalM[a]! - notionalM[b]!; break;
      case 'pnlUsd': cmp = pnlUsd[a]! - pnlUsd[b]!; break;
      case 'forecastProb': cmp = forecastProb[a]! - forecastProb[b]!; break;
      case 'realized': cmp = realized[a]! - realized[b]!; break;
    }
    return cmp !== 0 ? cmp * dir : a - b;
  });

  return copy;
}
