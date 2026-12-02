-- Diapositivas · menos consumo de Supabase (ejecutar UNA vez en Supabase → SQL Editor del proyecto «OPT control»)
-- Antes: cada guardado (cada pocos segundos mientras se edita) dejaba una copia completa en diapo_historial.
-- Ahora: como máximo una versión cada 3 minutos por presentación, y ninguna si no cambió nada.
-- No borra nada de lo que ya existe. Para volver atrás, ejecute de nuevo la función de supabase/instalar.sql.

create or replace function public.diapo_guardar_historial() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and old.data is distinct from new.data
     and not exists (select 1 from public.diapo_historial h where h.deck_id = old.deck_id and h.guardado > now() - interval '3 minutes') then
    insert into public.diapo_historial(deck_id, data) values (old.deck_id, old.data);
    delete from public.diapo_historial where deck_id = new.deck_id and id not in (select id from public.diapo_historial where deck_id = new.deck_id order by id desc limit 300);
  end if;
  return new;
end $$;
revoke all on function public.diapo_guardar_historial() from public, anon, authenticated;
create index if not exists diapo_historial_deck_idx on public.diapo_historial (deck_id, id desc);
