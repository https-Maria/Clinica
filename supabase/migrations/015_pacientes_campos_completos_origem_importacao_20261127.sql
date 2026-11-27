-- Schema já aplicado no Supabase da Clínica AnaCris. NÃO reaplicar na mesma instância.
-- Esta migração não contém dados pessoais de pacientes.


alter table public.patients
  add column cpf text,
  add column rg text,
  add column sex text,
  add column street text,
  add column street_number text,
  add column neighborhood text,
  add column city text,
  add column state text,
  add column postal_code text,
  add column occupation text,
  add column main_complaint text,
  add column insurance_provider text,
  add column insurance_member_number text,
  add column class_group text,
  add column weekdays text,
  add column service_category text,
  add column session_package_count integer check(session_package_count >= 0),
  add column sessions_completed_count integer check(sessions_completed_count >= 0),
  add column source_created_on date,
  add column import_source_filename text,
  add column import_source_sha256 text,
  add column import_source_row integer check(import_source_row >= 2),
  add column import_source_status text,
  add column cpf_check_digit_valid boolean,
  add column possible_duplicate_name boolean not null default false;
create unique index patient_import_source_row_uid
  on public.patients(import_source_sha256, import_source_row)
  where import_source_sha256 is not null and import_source_row is not null;
create index patient_cpf_idx on public.patients(cpf) where cpf is not null;
create index patient_source_group_idx on public.patients(import_source_sha256,possible_duplicate_name);
create table public.patient_import_batches(
  source_sha256 text primary key,
  filename text not null,
  source_row_count integer not null check(source_row_count>=0),
  imported_row_count integer not null check(imported_row_count>=0),
  duplicate_name_rows integer not null check(duplicate_name_rows>=0),
  invalid_cpf_rows integer not null check(invalid_cpf_rows>=0),
  imported_at timestamptz not null default now()
);
alter table public.patient_import_batches enable row level security;
revoke all on public.patient_import_batches from anon,authenticated;
grant select on public.patient_import_batches to authenticated;
create policy patient_import_batches_admin_read on public.patient_import_batches
  for select to authenticated using(
    exists(select 1 from public.clinic_members m where m.user_id=(select auth.uid()) and m.active and m.role='admin')
  );
create function public.preserve_patient_import_identity() returns trigger
language plpgsql set search_path='' as $$
begin
 if old.import_source_sha256 is not null and
   (new.import_source_sha256 is distinct from old.import_source_sha256 or
    new.import_source_row is distinct from old.import_source_row or
    new.import_source_filename is distinct from old.import_source_filename) then
   raise exception 'Identificação da importação é imutável';
 end if;
 return new;
end;
$$;
create trigger patients_preserve_import_identity before update on public.patients
for each row execute function public.preserve_patient_import_identity();

