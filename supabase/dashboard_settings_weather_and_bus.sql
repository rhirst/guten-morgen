-- Run in the Supabase SQL editor to support weather city selection and the bus schedule toggle.
-- weather_city / weather_latitude / weather_longitude: null = use browser geolocation (fallback: Chicago).
-- show_bus_schedule: false = hide bus schedule card and skip fetching CTA bus predictions.

alter table public.dashboard_settings
  add column if not exists weather_city text default null,
  add column if not exists weather_latitude double precision default null,
  add column if not exists weather_longitude double precision default null,
  add column if not exists show_bus_schedule boolean not null default false;
