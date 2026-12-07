import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ACCOUNT_NAV, ADMIN_NAV, SideNav } from '../Shell.jsx';

describe('SideNav', () => {
  it("faol bo'lim belgilanadi va bildirishnomalar soni chiqadi", () => {
    render(<SideNav items={ACCOUNT_NAV} tab="dashboard" onPick={() => {}} unread={3} title="Hisob" />);
    expect(screen.getByRole('button', { name: /Boshqaruv paneli/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: /Bildirishnomalar/ })).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it("bo'lim bosilganda onPick kalit bilan chaqiriladi", async () => {
    const onPick = jest.fn();
    const user = userEvent.setup();
    render(<SideNav items={ADMIN_NAV} tab="dashboard" onPick={onPick} title="Admin" />);
    await user.click(screen.getByRole('button', { name: /Kitoblar/ }));
    expect(onPick).toHaveBeenCalledWith('book');
  });
});
