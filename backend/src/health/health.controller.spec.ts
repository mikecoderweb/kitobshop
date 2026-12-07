import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('baza javob bersa: ok', async () => {
    const c = new HealthController({ query: jest.fn().mockResolvedValue([{ '?column?': 1 }]) } as any);
    await expect(c.check()).resolves.toMatchObject({ status: 'ok', db: 'up' });
  });

  it('baza javob bermasa: 503', async () => {
    const c = new HealthController({ query: jest.fn().mockRejectedValue(new Error('down')) } as any);
    await expect(c.check()).rejects.toThrow(ServiceUnavailableException);
  });
});
