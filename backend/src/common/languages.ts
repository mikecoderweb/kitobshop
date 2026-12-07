/** Kitob tillari: kod → nomi (frontend ham shu kodlarni ishlatadi) */
export const LANGUAGES = ['uz', 'ru', 'en', 'tr', 'kk'] as const;
export type Language = (typeof LANGUAGES)[number];
