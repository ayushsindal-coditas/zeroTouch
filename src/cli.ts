import { resolve, join } from 'node:path';
import { loadConfig, loadEnvFileIfPresent } from './core/config.js';
import { newRunId } from './core/orchestrator.js';
import { Factory } from './factory/lead.js';
import { opencodeAgents } from './index.js';
import { cloneDirFor, cloneOrUpdate, looksLikeUrl, parseGithubUrl } from './tools/clone.js';

// Usage: npm run run:cli -- <repoPath | https://github.com/owner/repo> "<feature request>"   (autonomous: no human gates)
const [repo, ...rest] = process.argv.slice(2);
const feature = rest.join(' ');
if (!repo || !feature) {
  console.error('Usage: npm run run:cli -- <repoPath | https://github.com/owner/repo> "<feature request>"');
  process.exit(2);
}
loadEnvFileIfPresent();
const cfg = loadConfig();
let repoPath = resolve(repo);
if (looksLikeUrl(repo)) {
  const ref = parseGithubUrl(repo);
  if (!ref) { console.error('Only https://github.com/<owner>/<repo> URLs can be cloned'); process.exit(2); }
  repoPath = (await cloneOrUpdate(ref, cloneDirFor(cfg.reposDir, ref), { token: cfg.githubToken, log: (m) => console.log(m) })).path;
}
const report = await new Factory(cfg, opencodeAgents(cfg), { repoPath, featureRequest: feature, requireApproval: false }, newRunId(), { echo: true }).run();
console.log(`\n${report.lastStatus}\n\n${report.status}${report.failureReason ? `: ${report.failureReason}` : ''}`);
console.log(`Delivery: ${report.delivery ? `${report.delivery.mode} — ${report.delivery.detail}` : '-'}`);
console.log(`Board: ${report.boardDir}\nReport: ${join(report.runDir, 'report.md')}`);
process.exit(report.status === 'COMPLETED' ? 0 : 1);
