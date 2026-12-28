-- Licence number is what an administrator will check in a later phase.
alter table mechanics add column if not exists licence_number text;
