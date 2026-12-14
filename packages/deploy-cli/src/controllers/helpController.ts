import {
  CLI_USAGE_TEXT,
  createSuccessfulResponse,
} from '../constants/index.ts';
import type { CliResponseEnvelope } from '../types/index.ts';

export async function helpController(): Promise<CliResponseEnvelope<string>> {
  return {
    ...createSuccessfulResponse('CLI usage displayed', CLI_USAGE_TEXT, 200),
    rawText: CLI_USAGE_TEXT,
  };
}
