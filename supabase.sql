
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null,
  manager_id text not null,
  month text not null,                       
  output_quality int not null check (output_quality between 1 and 5),
  attendance int not null check (attendance between 1 and 5),
  teamwork int not null check (teamwork between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now(),
  unique (employee_id, month)              
);

alter table reviews enable row level security;
create policy "demo read"   on reviews for select using (true);
create policy "demo insert" on reviews for insert with check (true);
create policy "demo update" on reviews for update using (true);
