alter table vehicles drop constraint if exists vehicles_type_check;
update vehicles set type = 'TWO_WHEELER' where type in ('MOTORCYCLE', 'SCOOTER');
alter table vehicles add constraint vehicles_type_check check (type in ('TWO_WHEELER', 'FOUR_WHEELER'));
