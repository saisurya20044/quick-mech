update service_categories as s
set price_min = v.price_min, price_max = v.price_max
from (values
  ('bike-not-starting', 100::int, 200::int),
  ('battery-failure', 80::int, 160::int),
  ('tyre-puncture', 60::int, 140::int),
  ('chain', 80::int, 160::int),
  ('brakes', 90::int, 180::int),
  ('clutch', 100::int, 200::int),
  ('engine', 120::int, 240::int),
  ('fuel', 70::int, 150::int),
  ('electrical', 80::int, 170::int),
  ('general', 70::int, 150::int),
  ('car-not-starting', 120::int, 240::int),
  ('car-battery', 90::int, 180::int),
  ('car-tyre', 80::int, 160::int),
  ('car-brakes', 100::int, 200::int),
  ('car-engine', 140::int, 260::int),
  ('car-fuel', 80::int, 160::int),
  ('car-electrical', 90::int, 180::int),
  ('car-ac', 100::int, 220::int),
  ('car-gear', 140::int, 280::int),
  ('car-general', 80::int, 180::int)
) as v(id, price_min, price_max)
where s.id = v.id;
