import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export class RunLogger {
  constructor(private file: string, private echo = false) {
    mkdirSync(dirname(file), { recursive: true });
  }
  log(msg: string): void {
    const line = `[${new Date().toISOString()}] ${msg}`;
    appendFileSync(this.file, line + '\n');
    if (this.echo) console.log(line);
  }
}
