/** PostgreSQL decimal → JS number (pg ularni satr sifatida qaytaradi) */
export const decimalTransformer = {
  to: (v: number) => v,
  from: (v: string) => (v == null ? v : parseFloat(v)),
};
