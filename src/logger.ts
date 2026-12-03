// tiny JSON logger, one line per event (easy to grep in docker).
// workflow code uses temporal's own `log` instead of this.
type Meta = Record<string, unknown>;

function emit(level: string, msg: string, meta?: Meta): void {
  const line = { level, time: new Date().toISOString(), msg, ...(meta ?? {}) };
  const out = level === 'error' ? console.error : console.log;
  out(JSON.stringify(line));
}

export const logger = {
  info: (msg: string, meta?: Meta) => emit('info', msg, meta),
  warn: (msg: string, meta?: Meta) => emit('warn', msg, meta),
  error: (msg: string, meta?: Meta) => emit('error', msg, meta),
};
