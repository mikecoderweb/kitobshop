export interface WeekTask {
  name: string;
  days: number;
}

/**
 * Ishlarni haftalarga bo'ladi (tartib saqlanadi, ochko'z usul).
 * Bir haftadagi kunlar yig'indisi `capacity` dan oshmaydi.
 * Sig'imdan katta bitta ish o'z haftasida yolg'iz qoladi (bo'sh hafta qo'shilmaydi).
 */
export function splitWeeks<T extends WeekTask>(tasks: T[], capacity = 5): T[][] {
  if (!Number.isFinite(capacity) || capacity <= 0) {
    throw new RangeError('capacity musbat son bo\'lishi kerak');
  }
  const result: T[][] = [];
  let week: T[] = [];
  let weekDays = 0;

  for (const task of tasks) {
    if (!Number.isFinite(task.days) || task.days < 0) {
      throw new RangeError(`"${task.name}" ishining kunlari noto'g'ri: ${task.days}`);
    }
    if (weekDays > 0 && weekDays + task.days > capacity) {
      result.push(week);
      week = [];
      weekDays = 0;
    }
    week.push(task);
    weekDays += task.days;
  }
  if (week.length > 0) result.push(week);
  return result;
}
