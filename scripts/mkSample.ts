import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { createSampleRepo } from './sampleRepo.js';
const d = mkdtempSync(join(tmpdir(), 'factory-sample-')); createSampleRepo(d); console.log(d);
