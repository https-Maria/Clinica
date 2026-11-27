-- Schema já aplicado no Supabase da Clínica AnaCris. NÃO reaplicar na mesma instância.
-- Esta migração não contém dados pessoais de pacientes.


create function public.import_patient_source_rows(
  p_source_sha256 text, p_source_filename text, p_rows jsonb
) returns integer
language plpgsql security invoker set search_path='' as $$
declare inserted_rows integer;
begin
  if p_source_sha256 !~ '^[0-9a-f]{64}$' or length(p_source_filename) > 300 then
    raise exception 'Origem de importação inválida';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 30 then
    raise exception 'Cada lote precisa ser uma lista com até 30 registros';
  end if;
  with rows as (
    select value as j from jsonb_array_elements(p_rows)
  ), added as (
    insert into public.patients(
      name,phone,email,birth_date,cpf,rg,sex,
      street,street_number,neighborhood,city,state,postal_code,
      occupation,main_complaint,insurance_provider,insurance_member_number,
      class_group,weekdays,service_category,
      session_package_count,sessions_completed_count,
      active,import_source_status,source_created_on,
      cpf_check_digit_valid,address,possible_duplicate_name,
      import_source_filename,import_source_sha256,import_source_row
    )
    select
      btrim(j->>'n'),j->>'p',j->>'e',(j->>'b')::date,j->>'c',j->>'g',j->>'s',
      j->>'t',j->>'u',j->>'v',j->>'w',j->>'x',j->>'z',
      j->>'o',j->>'q',j->>'i',j->>'j',
      j->>'k',j->>'d',j->>'a',
      (j->>'h')::integer,(j->>'l')::integer,
      (j->>'y')::boolean,case when (j->>'y')::boolean then 'active' else 'inactive' end,
      (j->>'m')::date,
      (j->>'f')::boolean,j->>'A',coalesce((j->>'D')::boolean,false),
      p_source_filename,p_source_sha256,(j->>'r')::integer
    from rows
    on conflict do nothing
    returning id
  )
  select count(*) into inserted_rows from added;
  return inserted_rows;
end;
$$;
revoke all on function public.import_patient_source_rows(text,text,jsonb) from public,anon,authenticated;

