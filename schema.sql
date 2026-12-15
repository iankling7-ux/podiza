-- Ejecutar UNA vez en Supabase > SQL Editor
create table public.profiles(
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_.]{3,20}$'),
  bio text not null default '' check (char_length(bio) <= 160),
  avatar text,
  check (avatar is null or starts_with(avatar, id::text || '/'))
);
create table public.posts(
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  image text,
  created_at timestamptz not null default now(),
  check (body <> '' or image is not null),
  check (image is null or starts_with(image, user_id::text || '/'))
);
create table public.likes(
  user_id uuid default auth.uid() references public.profiles on delete cascade,
  post_id bigint references public.posts on delete cascade,
  primary key (user_id, post_id)
);
create table public.saves(like public.likes including all);
alter table public.saves
  add foreign key (user_id) references public.profiles on delete cascade,
  add foreign key (post_id) references public.posts on delete cascade;
alter table public.saves alter user_id set default auth.uid();
create table public.follows(
  user_id uuid default auth.uid() references public.profiles on delete cascade,
  followed uuid references public.profiles on delete cascade,
  primary key (user_id, followed),
  check (user_id <> followed)
);
create table public.comments(
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  parent_id bigint references public.comments on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

-- Permisos: leer con sesión iniciada, escribir solo lo propio
do $$
declare t text;
begin
  foreach t in array array['profiles','posts','likes','saves','follows','comments'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, delete on public.%I to authenticated', t);
  end loop;
  foreach t in array array['posts','likes','saves','follows','comments'] loop
    execute format('create policy alta on public.%I for insert to authenticated with check (user_id = auth.uid())', t);
    execute format('create policy baja on public.%I for delete to authenticated using (user_id = auth.uid())', t);
  end loop;
  foreach t in array array['profiles','posts','likes','follows','comments'] loop
    execute format('create policy lectura on public.%I for select to authenticated using (true)', t);
  end loop;
end $$;
create policy lectura on public.saves for select to authenticated using (user_id = auth.uid());
revoke insert, delete on public.profiles from authenticated;
grant update (username, bio, avatar) on public.profiles to authenticated;
create policy editar on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Crea el perfil al registrarse
create function public.new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, username)
  values (new.id, lower(new.raw_user_meta_data->>'username'));
  return new;
end $$;
create trigger on_auth_user after insert on auth.users
  for each row execute function public.new_user();

-- Imágenes: máximo 5 MB, cada uno en su propia carpeta
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('media','media', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif']);
create policy media_alta on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy media_ver on storage.objects for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy media_baja on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
