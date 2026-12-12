/**
 * Test yordamchilari: backend'ni (fetch) soxtalashtirish.
 *
 *   const fetchMock = mockApi({
 *     'GET /book': [...],                       // massiv/obyekt → 200 { statusCode, data }
 *     'POST /order': ok({ id: 1 }, 201),        // aniq status
 *     'DELETE /book/1': fail(404, 'Topilmadi'), // xato javob
 *     'GET /order': (opts) => [...],            // funksiya ham bo'lishi mumkin
 *   });
 */
export const ok = (data, status = 200) => ({
  ok: true,
  status,
  json: async () => ({ statusCode: status, data }),
});

export const fail = (status, message) => ({
  ok: false,
  status,
  json: async () => ({ statusCode: status, message }),
});

const isResponse = (r) => r && typeof r === 'object' && typeof r.json === 'function' && 'ok' in r;

export function mockApi(routes = {}) {
  const fetchMock = jest.fn(async (url, opts = {}) => {
    const key = `${opts.method || 'GET'} ${String(url).replace('/api/v1', '')}`;
    if (!(key in routes)) return fail(404, `Mock yo'q: ${key}`);
    const route = routes[key];
    const result = typeof route === 'function' ? route(opts) : route;
    return isResponse(result) ? result : ok(result);
  });
  global.fetch = fetchMock;
  return fetchMock;
}

/** Berilgan metod va yo'lga ketgan barcha so'rovlar */
export const callsTo = (fetchMock, method, path) =>
  fetchMock.mock.calls.filter(([url, opts = {}]) => (opts.method || 'GET') === method && url === `/api/v1${path}`);

/** So'rov body'sini JSON sifatida o'qish */
export const bodyOf = (call) => JSON.parse(call[1].body);

export const CATS = [
  { id: 1, name: 'Badiiy adabiyot' },
  { id: 2, name: 'Dasturlash' },
];

export const BOOKS = [
  { id: 1, title: "O'tkan kunlar", author: 'Abdulla Qodiriy', price: 45000, is_featured: true, categoryId: 1, coverUrl: '/uploads/covers/1.jpg', format: 'ebook', contentFile: 'x.pdf', category: CATS[0], language: 'uz', availableCopies: 3 },
  { id: 2, title: 'Mehrobdan chayon', author: 'Abdulla Qodiriy', price: 30000, is_featured: false, categoryId: 1, coverUrl: '/uploads/covers/2.jpg', format: 'ebook', contentFile: 'x.pdf', category: CATS[0], language: 'uz', availableCopies: 0 },
  { id: 3, title: 'Toza kod', author: 'Robert Martin', price: 90000, is_featured: true, categoryId: 2, coverUrl: '/uploads/covers/3.jpg', format: 'ebook', contentFile: 'x.pdf', category: CATS[1], language: 'en', availableCopies: 1 },
];
