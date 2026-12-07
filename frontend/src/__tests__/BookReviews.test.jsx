import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookReviews from '../BookReviews.jsx';
import { bodyOf, callsTo, fail, mockApi, ok } from './helpers.js';

const loginAs = (id = 9) => {
  localStorage.setItem('token', 'tok');
  localStorage.setItem('user', JSON.stringify({ id, username: 'ali', role: 'user' }));
};
const EMPTY = { average: 0, count: 0, items: [] };

describe('Sharh — yulduzcha bilan baho berish', () => {
  it("'Baho' endi ochiladigan ro'yxat emas, 5 ta yulduz; standart baho 5", async () => {
    loginAs();
    mockApi({ 'GET /review/book/1': EMPTY });
    render(<BookReviews bookId={1} />);
    const group = await screen.findByRole('radiogroup', { name: 'Baho' });
    expect(group).toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByRole('radio', { name: '5 yulduz' })).toHaveAttribute('aria-checked', 'true');
  });

  it("3 yulduz tanlab yuborilsa, serverga rating: 3 ketadi", async () => {
    const user = userEvent.setup();
    loginAs();
    const fetchMock = mockApi({ 'GET /review/book/1': EMPTY, 'POST /review': ok({ id: 1 }, 201) });
    render(<BookReviews bookId={1} />);
    await user.click(await screen.findByRole('radio', { name: '3 yulduz' }));
    await user.type(screen.getByLabelText('Sharhingiz'), "O'rtacha");
    await user.click(screen.getByRole('button', { name: 'Sharh qoldirish' }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/review')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/review')[0])).toEqual({ bookId: 1, rating: 3, body: "O'rtacha" });
  });

  it("matnsiz (faqat yulduz) sharh ham yuboriladi, body bo'lmaydi", async () => {
    const user = userEvent.setup();
    loginAs();
    const fetchMock = mockApi({ 'GET /review/book/1': EMPTY, 'POST /review': ok({ id: 1 }, 201) });
    render(<BookReviews bookId={1} />);
    await user.click(await screen.findByRole('button', { name: 'Sharh qoldirish' }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/review')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/review')[0])).toEqual({ bookId: 1, rating: 5 });
  });

  it("faqat probeldan iborat matn yuborilmaydi (body bo'lmaydi)", async () => {
    const user = userEvent.setup();
    loginAs();
    const fetchMock = mockApi({ 'GET /review/book/1': EMPTY, 'POST /review': ok({ id: 1 }, 201) });
    render(<BookReviews bookId={1} />);
    await user.type(await screen.findByLabelText('Sharhingiz'), '    ');
    await user.click(screen.getByRole('button', { name: 'Sharh qoldirish' }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/review')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/review')[0]).body).toBeUndefined();
  });

  it("server xato qaytarsa (masalan, allaqachon sharh yozilgan) xabar chiqadi", async () => {
    const user = userEvent.setup();
    loginAs();
    mockApi({ 'GET /review/book/1': EMPTY, 'POST /review': fail(409, 'Siz bu kitobga sharh yozgansiz') });
    render(<BookReviews bookId={1} />);
    await user.click(await screen.findByRole('button', { name: 'Sharh qoldirish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Siz bu kitobga sharh yozgansiz');
  });

  it("o'rtacha baho yulduzcha va raqam bilan, har bir sharh o'z yulduzi bilan ko'rinadi", async () => {
    mockApi({ 'GET /review/book/1': { average: 4.5, count: 2, items: [
      { id: 1, userId: 3, username: 'vali', rating: 5, body: "Zo'r", verified: true },
      { id: 2, userId: 4, username: 'sher', rating: 2, body: 'Bo\'lar', verified: false },
    ] } });
    render(<BookReviews bookId={1} />);
    expect(await screen.findByText(/4\.5 \(2\)/)).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: '4.5 yulduz' })).toHaveLength(1);
    expect(screen.getByRole('img', { name: '5 yulduz' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2 yulduz' })).toBeInTheDocument();
  });

  it("allaqachon sharh yozgan foydalanuvchiga yulduzli forma ko'rsatilmaydi", async () => {
    loginAs(3);
    mockApi({ 'GET /review/book/1': { average: 5, count: 1, items: [{ id: 1, userId: 3, username: 'vali', rating: 5, body: '', verified: false }] } });
    render(<BookReviews bookId={1} />);
    expect(await screen.findByText(/Sharhingiz bor/)).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it("mehmonga yulduz formasi ko'rinmaydi", async () => {
    mockApi({ 'GET /review/book/1': EMPTY });
    render(<BookReviews bookId={1} />);
    expect(await screen.findByText('Sharh yozish uchun tizimga kiring.')).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });
});
