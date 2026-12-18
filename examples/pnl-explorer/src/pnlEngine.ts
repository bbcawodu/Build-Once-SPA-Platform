import {
  CALIBRATION_BINS,
  INTRADAY_BUCKETS,
  finalizePnlAggregation,
  runMeasuredBenchmark,
} from './pnlBenchmark.ts';
import { TRADING_DAY_MINUTES } from './pnlDataset.ts';
import {
  ASSET_CLASS_LIST,
  REGION_LIST,
  type BenchmarkComparison,
  type ColumnarPnlStore,
  type PnlAggregationResult,
  type PnlFilterState,
  type PnlTickRow,
} from './pnlTypes.ts';

const EPS = 1e-7;

/** Naive idiomatic JS object-row pipeline (.filter() + string-keyed maps + object property lookups). */
export function aggregateNaiveRows(rows: ReadonlyArray<PnlTickRow>, filter?: Partial<PnlFilterState>): PnlAggregationResult {
  const regFilter = filter?.region && filter.region !== 'ALL' ? filter.region : null;
  const assetFilter = filter?.assetClass && filter.assetClass !== 'ALL' ? filter.assetClass : null;
  const deskFilter = filter?.desk && filter.desk !== 'ALL' ? filter.desk : null;
  const query = (filter?.searchQuery ?? '').trim().toLowerCase();

  const matching = rows.filter((row) => {
    if (regFilter && row.region !== regFilter) return false;
    if (assetFilter && row.assetClass !== assetFilter) return false;
    if (deskFilter && row.desk !== deskFilter) return false;
    if (query && !`${row.tickId} ${row.region} ${row.assetClass} ${row.desk}`.toLowerCase().includes(query)) return false;
    return true;
  });

  const regionMap: Record<string, number> = { Americas: 0, EMEA: 0, APAC: 0 };
  const bucketMap = new Map<string, number>();
  const binCounts = new Int32Array(CALIBRATION_BINS);
  const binPredSum = new Float64Array(CALIBRATION_BINS);
  const binRealSum = new Float64Array(CALIBRATION_BINS);

  let totalPnlUsd = 0;
  let totalNotionalM = 0;
  let brierSum = 0;
  let logLossSum = 0;

  for (const row of matching) {
    const bucket = Math.min(INTRADAY_BUCKETS - 1, Math.floor((row.minuteSlot / TRADING_DAY_MINUTES) * INTRADAY_BUCKETS));
    const bin = Math.min(CALIBRATION_BINS - 1, Math.floor(row.forecastProb * CALIBRATION_BINS));
    const p = Math.min(1 - EPS, Math.max(EPS, row.forecastProb));
    const diff = row.forecastProb - row.realized;
    const bKey = `${bucket}:${row.region}`;

    totalPnlUsd += row.pnlUsd;
    totalNotionalM += row.notionalM;
    regionMap[row.region] = (regionMap[row.region] ?? 0) + row.pnlUsd;
    bucketMap.set(bKey, (bucketMap.get(bKey) ?? 0) + row.pnlUsd);

    binCounts[bin] = (binCounts[bin] ?? 0) + 1;
    binPredSum[bin] = (binPredSum[bin] ?? 0) + row.forecastProb;
    binRealSum[bin] = (binRealSum[bin] ?? 0) + row.realized;
    brierSum += diff * diff;
    logLossSum += -(row.realized * Math.log(p) + (1 - row.realized) * Math.log(1 - p));
  }

  const regionSums = new Float64Array([regionMap['Americas'] ?? 0, regionMap['EMEA'] ?? 0, regionMap['APAC'] ?? 0]);
  const bucketRegionPnl = new Float64Array(INTRADAY_BUCKETS * 3);

  for (let b = 0; b < INTRADAY_BUCKETS; b += 1) {
    bucketRegionPnl[b * 3] = bucketMap.get(`${b}:Americas`) ?? 0;
    bucketRegionPnl[b * 3 + 1] = bucketMap.get(`${b}:EMEA`) ?? 0;
    bucketRegionPnl[b * 3 + 2] = bucketMap.get(`${b}:APAC`) ?? 0;
  }

  return finalizePnlAggregation(matching.length, totalPnlUsd, totalNotionalM, regionSums, bucketRegionPnl, binCounts, binPredSum, binRealSum, brierSum, logLossSum);
}

/** Columnar TypedArray (kdb+/pandas-style) sequential scan with integer mask predicates and zero heap allocation. */
export function aggregateColumnarStore(store: ColumnarPnlStore, filter?: Partial<PnlFilterState>): PnlAggregationResult {
  const regCode = filter?.region && filter.region !== 'ALL' ? REGION_LIST.indexOf(filter.region) : -1;
  const assetCode = filter?.assetClass && filter.assetClass !== 'ALL' ? ASSET_CLASS_LIST.indexOf(filter.assetClass) : -1;
  const deskCode = filter?.desk && filter.desk !== 'ALL' ? store.desks.findIndex((d) => d.name === filter.desk) : -1;
  const query = (filter?.searchQuery ?? '').trim().toLowerCase();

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

  let matchedRows = 0;
  let totalPnlUsd = 0;
  let totalNotionalM = 0;
  let brierSum = 0;
  let logLossSum = 0;

  const regionSums = new Float64Array(3);
  const bucketRegionPnl = new Float64Array(INTRADAY_BUCKETS * 3);
  const binCounts = new Int32Array(CALIBRATION_BINS);
  const binPredSum = new Float64Array(CALIBRATION_BINS);
  const binRealSum = new Float64Array(CALIBRATION_BINS);

  const { length, regionCode: rArr, assetCode: aArr, deskCode: dArr, tickId: idArr, minuteSlot: mArr, notionalM: nArr, pnlUsd: pArr, forecastProb: fArr, realized: yArr } = store;

  for (let i = 0; i < length; i += 1) {
    const r = rArr[i]!;
    if (regCode >= 0 && r !== regCode) continue;
    if (assetCode >= 0 && aArr[i]! !== assetCode) continue;

    const d = dArr[i]!;
    if (deskCode >= 0 && d !== deskCode) continue;
    if (query) {
      if (numericQuery) {
        if (!String(idArr[i]!).includes(query)) continue;
      } else if ((deskMask & (1 << d)) === 0) {
        continue;
      }
    }

    const pnl = pArr[i]!;
    const prob = fArr[i]!;
    const y = yArr[i]!;

    const bucket = Math.min(INTRADAY_BUCKETS - 1, ((mArr[i]! * INTRADAY_BUCKETS) / TRADING_DAY_MINUTES) | 0);
    const bin = Math.min(CALIBRATION_BINS - 1, (prob * CALIBRATION_BINS) | 0);
    const pClamped = prob < EPS ? EPS : prob > 1 - EPS ? 1 - EPS : prob;
    const diff = prob - y;

    matchedRows += 1;
    totalPnlUsd += pnl;
    totalNotionalM += nArr[i]!;
    regionSums[r] = regionSums[r]! + pnl;
    const idx = bucket * 3 + r;
    bucketRegionPnl[idx] = bucketRegionPnl[idx]! + pnl;

    binCounts[bin] = binCounts[bin]! + 1;
    binPredSum[bin] = binPredSum[bin]! + prob;
    binRealSum[bin] = binRealSum[bin]! + y;
    brierSum += diff * diff;
    logLossSum += -(y * Math.log(pClamped) + (1 - y) * Math.log(1 - pClamped));
  }

  return finalizePnlAggregation(matchedRows, totalPnlUsd, totalNotionalM, regionSums, bucketRegionPnl, binCounts, binPredSum, binRealSum, brierSum, logLossSum);
}

/** Convenience wrapper executing the live timed naive vs. columnar benchmark over the generated dataset. */
export function runLivePnlBenchmark(
  rows: ReadonlyArray<PnlTickRow>,
  store: ColumnarPnlStore,
  iterations: number = 8,
): BenchmarkComparison {
  return runMeasuredBenchmark(rows, store, aggregateNaiveRows, aggregateColumnarStore, iterations);
}
