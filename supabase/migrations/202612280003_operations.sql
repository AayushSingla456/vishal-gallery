create function public.consume_request(src text) returns boolean language plpgsql set search_path='' as $$
declare n int;
begin
 delete from public.rate_limits where expires_at < now();
 insert into public.rate_limits values(src,1,now()+interval '15 minutes')
 on conflict(source_hash) do update set hits=public.rate_limits.hits+1 returning hits into n;
 return n<=5;
end $$;
revoke all on function public.consume_request(text) from public,anon,authenticated;
grant execute on function public.consume_request(text) to service_role;
create function public.log_edit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null then
 insert into public.activity_log(actor_id,action,entity_type,entity_id)
 values(auth.uid(),tg_op,tg_table_name,(coalesce(to_jsonb(new),to_jsonb(old))->>'id')::uuid);
 end if;
 return null;
end $$;
do $$
declare t text;
begin
 foreach t in array array['products','categories','collections','product_variants','product_media','site_settings','enquiries','collection_products'] loop
 execute format('create trigger edit after insert or update or delete on public.%I for each row execute function public.log_edit()',t);
 end loop;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('gallery-inbox','gallery-inbox',false,26214400,array['image/jpeg','image/png','image/webp','image/avif','model/gltf-binary']);
grant select,insert,update,delete on public.users, public.products,public.categories,public.collections,public.site_settings,public.product_media,public.product_variants,public.collection_products,public.activity_log to service_role;

