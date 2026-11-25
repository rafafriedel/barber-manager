import type { Clock } from '../../application/ports/ports.js';

/** Relógio do fuso da barbearia (offset fixo em minutos em relação ao UTC). */
export class SystemClock implements Clock {
  constructor(private readonly tzOffsetMinutes: number) {}

  agora(): Date {
    return new Date();
  }

  hoje(): string {
    return this.local().toISOString().slice(0, 10);
  }

  minutoAtual(): number {
    const d = this.local();
    return d.getUTCHours() * 60 + d.getUTCMinutes();
  }

  private local(): Date {
    return new Date(Date.now() + this.tzOffsetMinutes * 60_000);
  }
}
