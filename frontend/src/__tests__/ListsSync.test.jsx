import { applyServerLists, loadLists, listOf, toggleList } from '../shelf-lists.js';
import { pullLists, pushList } from '../reading-sync.js';
import { callsTo, bodyOf, mockApi, ok } from './helpers.js';

describe('to\'plamlar sinxroni', () => {
  it("birinchi sinxron: birlashtiradi va mahalliylarni ko'taradi; keyin server asosiy manba", () => {
    toggleList('later', 1); toggleList('later', 2);
    const a = applyServerLists({ later: [3], done: [2] });
    expect(a.lists).toEqual({ later: [3, 1], done: [2] });
    expect(a.up).toEqual([[1, 'later']]);
    expect(loadLists()).toEqual(a.lists);
    expect(listOf(a.lists, 2)).toBe('done');
    expect(listOf(a.lists, 9)).toBeNull();
    // boshqa qurilmada 3 o'chirildi, 1 ham yo'q — endi server aytganidek bo'ladi
    const b = applyServerLists({ later: [], done: [2] });
    expect(b.lists).toEqual({ later: [], done: [2] });
    expect(b.up).toEqual([]);
    expect(loadLists()).toEqual({ later: [], done: [2] });
  });
  it("kirmagan foydalanuvchi uchun hech narsa so'ralmaydi", async () => {
    localStorage.removeItem('token');
    const f = mockApi({});
    expect(await pullLists()).toBeNull();
    pushList(1, 'later');
    expect(f).not.toHaveBeenCalled();
  });
  it("kirgan foydalanuvchi: oladi va yuboradi; xatoda null", async () => {
    localStorage.setItem('token', 't');
    const f = mockApi({ 'GET /reading/lists': ok({ later: [1, 'x'], done: [2] }), 'PUT /reading/lists/5': ok({ later: [], done: [] }) });
    expect(await pullLists()).toEqual({ later: [1], done: [2] });
    pushList(5, null);
    await Promise.resolve();
    expect(bodyOf(callsTo(f, 'PUT', '/reading/lists/5')[0])).toEqual({ list: null });
    mockApi({});
    expect(await pullLists()).toBeNull();
  });
});
