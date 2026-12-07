import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminRequests, { collectRequests } from '../AdminRequests.jsx';
import { BOOKS, callsTo, mockApi, ok } from './helpers.js';

const ORDERS = [
  { id: 1, customer_name: 'Ali', quantity: 1, paymentStatus: 'unpaid', status: 'new', book: BOOKS[0], createdAt: '2026-12-01T10:00:00Z' },
  { id: 2, customer_name: 'Vali', quantity: 1, paymentStatus: 'paid', status: 'new', book: BOOKS[1], createdAt: '2026-12-02T10:00:00Z' },
  { id: 3, customer_name: 'Sobir', quantity: 1, paymentStatus: 'unpaid', status: 'cancelled', book: BOOKS[1], createdAt: '2026-12-02T11:00:00Z' },
];
const RENTALS = [{ id: 5, days: 7, book: BOOKS[2], user: { username: 'laylo' }, createdAt: '2026-12-03T10:00:00Z' }];
const EXTS = [{ id: 8, days: 7, rentalId: 5, rental: { book: BOOKS[2], user: { username: 'laylo' } }, createdAt: '2026-12-04T10:00:00Z' }];

describe('collectRequests', () => {
  it("faqat kutilayotganlarni yig'adi va yangisini birinchi qo'yadi", () => {
    const r = collectRequests({ orders: ORDERS, rentals: RENTALS, extensions: EXTS });
    expect(r.map((x) => x.key)).toEqual(['e8', 'r5', 'o1']);
  });
  it("bo'sh kirishda yiqilmaydi", () => {
    expect(collectRequests({})).toEqual([]);
  });
});

describe('<AdminRequests>', () => {
  const routes = (extra = {}) => ({ 'GET /order': ORDERS, 'GET /rental?status=pending': RENTALS, 'GET /rental/extensions?status=pending': EXTS, ...extra });

  it("so'rovlarni turi bilan ko'rsatadi", async () => {
    mockApi(routes());
    render(<AdminRequests />);
    expect(await screen.findByText(/3 ta kutmoqda/)).toBeInTheDocument();
    expect(screen.getByText("Kitob so'rovi")).toBeInTheDocument();
    expect(screen.getByText("Ijara so'rovi")).toBeInTheDocument();
    expect(screen.getByText('Uzaytirish')).toBeInTheDocument();
  });

  it("kitob so'rovini tasdiqlaydi: to'langan deb belgilanadi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(routes({ 'PATCH /order/1': ok({}) }));
    render(<AdminRequests />);
    const item = (await screen.findByText(BOOKS[0].title)).closest('li');
    await user.click(within(item).getByRole('button', { name: /Tasdiqlash/ }));
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', '/order/1')).toHaveLength(1));
    expect(JSON.parse(callsTo(fetchMock, 'PATCH', '/order/1')[0][1].body)).toEqual({ paymentStatus: 'paid' });
  });

  it("rad etish ikki bosqichli: avval so'raydi, keyin bekor qiladi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(routes({ 'PATCH /order/1': ok({}) }));
    render(<AdminRequests />);
    const item = (await screen.findByText(BOOKS[0].title)).closest('li');
    await user.click(within(item).getByRole('button', { name: 'Rad etish' }));
    expect(callsTo(fetchMock, 'PATCH', '/order/1')).toHaveLength(0);
    await user.click(within(item).getByRole('button', { name: /Ha, rad etilsin/ }));
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', '/order/1')).toHaveLength(1));
    expect(JSON.parse(callsTo(fetchMock, 'PATCH', '/order/1')[0][1].body)).toEqual({ status: 'cancelled' });
  });

  it("ijara va uzaytirish to'g'ri endpointlarga boradi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(routes({ 'POST /rental/5/confirm': ok({}), 'POST /rental/extensions/8/confirm': ok({}) }));
    render(<AdminRequests />);
    await screen.findByText(/3 ta kutmoqda/);
    const [ext, rental] = screen.getAllByRole('listitem');
    await user.click(within(rental).getByRole('button', { name: /Tasdiqlash/ }));
    await user.click(within(ext).getByRole('button', { name: /Tasdiqlash/ }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental/5/confirm')).toHaveLength(1));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental/extensions/8/confirm')).toHaveLength(1));
  });

  it("hammasi ko'rib chiqilgan bo'lsa xabar chiqadi", async () => {
    mockApi({ 'GET /order': [], 'GET /rental?status=pending': [], 'GET /rental/extensions?status=pending': [] });
    render(<AdminRequests />);
    expect(await screen.findByText(/kutilayotgan so'rov yo'q/)).toBeInTheDocument();
  });
});
