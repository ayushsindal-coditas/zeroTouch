import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig, loadEnvFileIfPresent } from '../src/core/config.js';
import { newRunId } from '../src/core/orchestrator.js';
import { Factory } from '../src/factory/lead.js';
import { opencodeAgents } from '../src/index.js';
import { createSampleRepo } from './sampleRepo.js';

loadEnvFileIfPresent();
const cfg = loadConfig();
const repo = mkdtempSync(join(tmpdir(), 'factory-sample-'));
createSampleRepo(repo);
console.log(`Sample repo: ${repo}`);

const feature = process.argv.slice(2).join(' ') ||
  'Add a divide(a, b) function to the calculator that returns a / b, throws a RangeError("Division by zero") when b is 0, ' +
  'validates inputs like the other functions, is covered by tests, and is documented in the README API list.';

const report = await new Factory(cfg, opencodeAgents(cfg), { repoPath: repo, featureRequest: feature, requireApproval: false }, newRunId(), { echo: true }).run();

console.log('\n================ RESULT ================');
console.log(report.lastStatus);
console.log(`\nStatus: ${report.status}${report.failureReason ? ` — ${report.failureReason}` : ''}`);
console.log(`Issues: ${report.issues.map((i) => `${i.id} ${i.status} (${i.reviewRounds} rework)`).join(', ')}`);
console.log(`Delivery: ${report.delivery ? `${report.delivery.mode} — ${report.delivery.detail}` : '-'}`);
console.log(`Modified files: ${report.modifiedFiles.map((f) => `${f.status} ${f.file}`).join(', ')}`);
console.log(`Board: ${report.boardDir}`);
console.log(`Report: ${join(report.runDir, 'report.md')}`);
console.log('\n' + readFileSync(join(report.runDir, 'diff.patch'), 'utf8'));
process.exit(report.status === 'COMPLETED' ? 0 : 1);
