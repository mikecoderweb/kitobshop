import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Notes from '../Notes.jsx';
import { addNote, loadNotes, MAX_NOTES, MAX_TEXT, removeNote, updateNote } from '../notes.js';

describe('notes.js', () => {
  it("qo'shadi, joy bo'yicha tartiblaydi va o'chiradi", () => {
    addNote(1, { pos: 300, text: 'ikkinchi' });
    addNote(1, { pos: 10, text: 'birinchi' });
    expect(loadNotes(1).map((n) => n.text)).toEqual(['birinchi', 'ikkinchi']);
    const id = loadNotes(1)[0].id;
    removeNote(1, id);
    expect(loadNotes(1)).toHaveLength(1);
  });
  it('matn kesiladi va kitoblar bir-biridan ajralgan', () => {
    addNote(2, { pos: 1, text: ` ${'x'.repeat(900)} ` });
    expect(loadNotes(2)[0].text).toHaveLength(MAX_TEXT);
    expect(loadNotes(3)).toEqual([]);
  });
  it('buzilgan ma\'lumotda yiqilmaydi', () => {
    localStorage.setItem('notes:9', '{buzuq');
    expect(loadNotes(9)).toEqual([]);
    localStorage.setItem('notes:9', '{"a":1}');
    expect(loadNotes(9)).toEqual([]);
  });
  it('soni cheklangan; tahrirlash ishlaydi', () => {
    for (let i = 0; i < MAX_NOTES + 5; i++) addNote(4, { pos: i, text: 'n' });
    expect(loadNotes(4)).toHaveLength(MAX_NOTES);
    addNote(5, { pos: 1, text: 'eski' });
    updateNote(5, loadNotes(5)[0].id, 'yangi');
    expect(loadNotes(5)[0].text).toBe('yangi');
  });
});

describe('<Notes>', () => {
  it("audio: hozirgi vaqtga xatcho'p qo'yadi va bosilganda o'tadi", async () => {
    const user = userEvent.setup();
    const onJump = jest.fn();
    render(<Notes bookId={7} kind="time" getPos={() => 125.8} onJump={onJump} />);
    expect(screen.getByText(/Hali xatcho'p yo'q/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Qayd matni'), 'yaxshi joy');
    await user.click(screen.getByRole('button', { name: /Shu joyga xatcho'p/ }));
    const item = screen.getByText('yaxshi joy').closest('li');
    expect(within(item).getByRole('button', { name: /2:05/ })).toBeInTheDocument();
    await user.click(within(item).getByRole('button', { name: /2:05/ }));
    expect(onJump).toHaveBeenCalledWith(125);
    expect(loadNotes(7)).toHaveLength(1);
  });
  it("PDF: sahifa bo'yicha; o'chirish ishlaydi", async () => {
    const user = userEvent.setup();
    render(<Notes bookId={8} kind="page" getPos={() => 14} />);
    await user.click(screen.getByRole('button', { name: /Shu joyga xatcho'p/ }));
    expect(screen.getByRole('button', { name: /Sahifa 14/ })).toBeInTheDocument();
    expect(screen.getByText(/Qaydsiz xatcho'p/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: "O'chirish" }));
    expect(screen.getByText(/Hali xatcho'p yo'q/)).toBeInTheDocument();
  });
  it("joysiz (interaktiv): bo'sh qayd qo'shilmaydi", async () => {
    const user = userEvent.setup();
    render(<Notes bookId={10} kind="free" />);
    await user.click(screen.getByRole('button', { name: /Qayd qo'shish/ }));
    expect(loadNotes(10)).toEqual([]);
    await user.type(screen.getByLabelText('Qayd matni'), 'eslatma');
    await user.click(screen.getByRole('button', { name: /Qayd qo'shish/ }));
    expect(screen.getByText('eslatma')).toBeInTheDocument();
  });
});
