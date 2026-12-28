alter table service_categories add column if not exists kind text not null default 'TWO_WHEELER';
alter table service_categories drop constraint if exists service_categories_kind_check;
alter table service_categories add constraint service_categories_kind_check check (kind in ('TWO_WHEELER', 'FOUR_WHEELER'));

insert into service_categories
  (id, name, description, duration_min, price_min, price_max, sort_order, kind)
values
  ('car-not-starting', 'Car will not start', 'The engine will not turn over or starts and dies.', 45, 400, 1500, 11, 'FOUR_WHEELER'),
  ('car-battery', 'Car battery', 'A flat battery or a jump-start.', 30, 300, 1200, 12, 'FOUR_WHEELER'),
  ('car-tyre', 'Car tyre', 'A flat tyre or a puncture at the roadside.', 30, 250, 900, 13, 'FOUR_WHEELER'),
  ('car-brakes', 'Car brakes', 'Soft pedal, grinding, or a brake that will not hold.', 40, 400, 1800, 14, 'FOUR_WHEELER'),
  ('car-engine', 'Car engine', 'Noise, overheating, smoke, or lost power.', 50, 500, 2500, 15, 'FOUR_WHEELER'),
  ('car-fuel', 'Car fuel', 'Empty tank, no fuel delivery, or a leak.', 30, 250, 1000, 16, 'FOUR_WHEELER'),
  ('car-electrical', 'Car electrical', 'Lights, horn, wiring, or a charging fault.', 40, 300, 1500, 17, 'FOUR_WHEELER'),
  ('car-ac', 'Car cooling', 'Overheating or the cooling system has failed.', 40, 400, 2000, 18, 'FOUR_WHEELER'),
  ('car-gear', 'Car gearbox', 'It will not go into gear or slips out of gear.', 45, 500, 2500, 19, 'FOUR_WHEELER'),
  ('car-general', 'Other car fault', 'Anything else that can be tried on the spot.', 40, 300, 1500, 20, 'FOUR_WHEELER')
on conflict (id) do nothing;
