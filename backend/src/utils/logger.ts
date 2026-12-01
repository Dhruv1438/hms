// Thin seam so a real logger can be swapped in later without touching callers.
// Never pass passwords, tokens, API keys, emails or card numbers as context.
type LogContext = Readonly<Record<string, string | number | boolean | null>>;
type LogInput = { message: string; context?: LogContext };

function write(input: { level: 'debug' | 'info' | 'warn' | 'error'; entry: LogInput }): void {
  const line = JSON.stringify({ level: input.level, time: new Date().toISOString(), message: input.entry.message, ...input.entry.context });
  if (input.level === 'error' || input.level === 'warn') console.error(line);
  else console.log(line);
}

export const logger = {
  debug: (entry: LogInput) => { if (process.env['NODE_ENV'] !== 'production') write({ level: 'debug', entry }); },
  info: (entry: LogInput) => write({ level: 'info', entry }),
  warn: (entry: LogInput) => write({ level: 'warn', entry }),
  error: (entry: LogInput) => write({ level: 'error', entry }),
};
