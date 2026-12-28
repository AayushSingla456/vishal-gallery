create table public.enquiries (
 id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 1 and 120),
 phone text not null check(phone ~ '^[+]?[0-9]{10,15}$'), product_id uuid references public.products on delete set null,
 product_name text, options jsonb, message text check(length(message)<=3000),
 created_at timestamptz not null default now(), notes text,
 status text not null default 'New' check(status in ('New','Contacted','Visit planned','Closed'))
);
create index enquiry_date on public.enquiries(created_at desc);
create index enquiry_status on public.enquiries(status,created_at desc);
create index enquiry_product on public.enquiries(product_id,created_at desc);
create index enquiry_phone on public.enquiries(phone text_pattern_ops);
create index enquiry_name on public.enquiries(lower(name) text_pattern_ops);
create table public.activity_log (
 id uuid primary key default gen_random_uuid(), actor_id uuid references public.users on delete set null,
 action text not null, entity_type text not null, entity_id uuid, created_at timestamptz default now()
);
create index activity_date on public.activity_log(created_at desc);
create table public.enquiry_alerts (
 enquiry_id uuid primary key references public.enquiries on delete cascade,
 state text not null default 'pending' check(state in ('pending','sending','sent','failed')),
 attempts int not null default 0, next_attempt_at timestamptz default now(), sent_at timestamptz
);
create index due on public.enquiry_alerts(next_attempt_at) where state<>'sent';
create table public.rate_limits (
 source_hash text primary key, hits int not null, expires_at timestamptz not null
);
create index expiry on public.rate_limits(expires_at);
do $$
declare t text;
begin
 foreach t in array array['enquiries','enquiry_alerts','activity_log','rate_limits'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to service_role',t);
  if t<>'rate_limits' then
   execute format('grant select on public.%I to authenticated',t);
   execute format('create policy admin_read on public.%I for select to authenticated using ((select public.is_admin()))',t);
  end if;
 end loop;
end $$;
grant update(notes,status) on public.enquiries to authenticated;
create policy follow_up on public.enquiries for update to authenticated using ((select public.is_admin()));
create function public.queue_alert() returns trigger language plpgsql set search_path='' as $$
begin
 insert into public.enquiry_alerts(enquiry_id) values(new.id);
 return new;
end $$;
create trigger enqueue after insert on public.enquiries for each row execute function public.queue_alert();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('gallery-images','gallery-images',false,8388608,array['image/jpeg','image/png','image/webp','image/avif']),
 ('gallery-models','gallery-models',false,26214400,array['model/gltf-binary']);
create policy gallery_admin_read on storage.objects for select to authenticated using
 (bucket_id in ('gallery-images','gallery-models') and (select public.is_admin()));
-- Media mutations go through the server validation route only.
