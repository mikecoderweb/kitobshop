-- Docker'siz, qo'lda yaratish uchun:  psql -U postgres -f database/create-db.sql
CREATE USER kitob WITH PASSWORD 'kitob123';
CREATE DATABASE kitobshop OWNER kitob;
GRANT ALL PRIVILEGES ON DATABASE kitobshop TO kitob;
-- Jadvallar (users, categories, books, orders) backend birinchi ishga tushganda o'zi yaratiladi.
