create unique index if not exists users_one_admin_idx on users ((1)) where role = 'ADMIN';
