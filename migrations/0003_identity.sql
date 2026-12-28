-- Passwords live in Better Auth's account table, not on the domain user.
alter table users drop column if exists password_hash;
