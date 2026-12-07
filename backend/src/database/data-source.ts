import 'reflect-metadata';
import { DataSource } from 'typeorm';

/** Migration yaratish/ishga tushirish uchun (TypeORM CLI). Ilova ichida ishlatilmaydi. */
export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: +(process.env.DB_PORT || 5432),
  username: process.env.DB_USER || 'kitob',
  password: process.env.DB_PASSWORD || 'kitob123',
  database: process.env.DB_NAME || 'kitobshop',
  entities: [__dirname + '/../**/*.entity.{ts,js}'],
  migrations: [__dirname + '/migrations/*.{ts,js}'],
  synchronize: false,
});
