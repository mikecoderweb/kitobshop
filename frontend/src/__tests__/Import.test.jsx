import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminImport from '../AdminImport.jsx';
import { parseCsv, rowsToItems } from '../csv.js';
import { bodyOf, callsTo, mockApi, ok } from './helpers.js';

describe('csv', () => {
  it("vergul, nuqtali vergul va Tab ajratgichlarini taniydi", () => {
    expect(parseCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseCsv('a;b\n1;2')).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseCsv('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]);
  });
  it("qo'shtirnoq ichidagi vergul, qo'sh qo'shtirnoq va yangi qatorni to'g'ri o'qiydi", () => {
    expect(parseCsv('t,a\n"Kitob, ikkinchi","Ali ""Bek""\nKatta"')).toEqual([['t', 'a'], ['Kitob, ikkinchi', 'Ali "Bek"\nKatta']]);
  });
  it("BOM, CRLF va bo'sh qatorlarga chidamli", () => {
    expect(parseCsv('﻿a,b\r\n1,2\r\n\r\n3,4\r\n')).toEqual([['a', 'b'], ['1', '2'], ['3', '4']]);
    expect(parseCsv('')).toEqual([]);
  });
  it("o'zbekcha sarlavhalarni taniydi va yetishmaganini aytadi", () => {
    const r = rowsToItems(parseCsv('Kitob nomi,Muallif,Kategoriya,Narxi\nA,B,C,5'));
    expect(r.missing).toEqual([]);
    expect(r.items).toEqual([{ title: 'A', author: 'B', category: 'C', price: '5' }]);
    expect(rowsToItems(parseCsv('title,author\nA,B')).missing).toEqual(['category']);
    expect(rowsToItems([]).missing.length).toBe(3);
  });
});

describe('<AdminImport>', () => {
  const TODO = [{ id: 1, title: 'Muqovasiz', author: 'X', coverUrl: null, format: 'physical' }, { id: 2, title: 'To\'liq', author: 'Y', coverUrl: '/c.png', format: 'physical' }];

  it("namunani ko'rsatadi, yuboradi va natijani chiqaradi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({
      'GET /book/admin/all': TODO,
      'POST /book/import': ok({ created: 1, items: [{ id: 9, title: 'A' }], skipped: [{ row: 2, title: 'B', reason: 'Bu kitob allaqachon bor' }] }, 201),
    });
    render(<AdminImport />);
    await user.click(screen.getByRole('button', { name: 'Namuna' }));
    expect(screen.getByText(/2 ta qator tayyor/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Import qilish' }));
    expect(await screen.findByText(/1 ta kitob yaratildi/)).toBeInTheDocument();
    expect(screen.getByText(/2-qator «B»: Bu kitob allaqachon bor/)).toBeInTheDocument();
    expect(bodyOf(callsTo(fetchMock, 'POST', '/book/import')[0]).items).toHaveLength(2);
  });

  it("majburiy ustun yo'q bo'lsa yuborish tugmasi o'chiq", async () => {
    mockApi({ 'GET /book/admin/all': [] });
    render(<AdminImport />);
    fireEvent.change(screen.getByLabelText('CSV matni'), { target: { value: 'title,author\nA,B' } });
    expect(screen.getByRole('alert')).toHaveTextContent('category');
    expect(screen.getByRole('button', { name: 'Import qilish' })).toBeDisabled();
  });

  it("tugallanmagan kitoblar ro'yxati faqat ko'rinmaydiganlarni chiqaradi", async () => {
    mockApi({ 'GET /book/admin/all': TODO });
    render(<AdminImport />);
    await waitFor(() => expect(screen.getByText('Muqovasiz')).toBeInTheDocument());
    expect(screen.queryByText("To'liq")).not.toBeInTheDocument();
  });
});
