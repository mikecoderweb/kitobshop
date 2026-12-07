import { lastValueFrom, of } from 'rxjs';
import { ResponseInterceptor } from './response.interceptor';

const contextWithStatus = (statusCode: number): any => ({
  switchToHttp: () => ({ getResponse: () => ({ statusCode }) }),
});

describe('ResponseInterceptor', () => {
  const interceptor = new ResponseInterceptor();

  it('javobni { statusCode, data } shaklida o\'raydi', async () => {
    const next: any = { handle: () => of({ id: 1, title: 'Kitob' }) };

    const result = await lastValueFrom(interceptor.intercept(contextWithStatus(200), next));

    expect(result).toEqual({ statusCode: 200, data: { id: 1, title: 'Kitob' } });
  });

  it('HTTP statusni response obyektidan oladi', async () => {
    const next: any = { handle: () => of({ id: 1 }) };

    const result: any = await lastValueFrom(interceptor.intercept(contextWithStatus(201), next));

    expect(result.statusCode).toBe(201);
  });

  it("massivni ham o'zgartirmasdan data ichiga joylaydi", async () => {
    const next: any = { handle: () => of([1, 2, 3]) };

    const result: any = await lastValueFrom(interceptor.intercept(contextWithStatus(200), next));

    expect(result.data).toEqual([1, 2, 3]);
  });
});
