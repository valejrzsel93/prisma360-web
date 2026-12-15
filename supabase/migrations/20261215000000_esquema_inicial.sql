-- Prisma 360 · esquema inicial para un proyecto Supabase NUEVO (reconstruido desde el proyecto original)
create extension if not exists citext with schema public;

create sequence if not exists cotizacion_numero_seq;

create table admin_profiles (
  user_id uuid primary key references auth.users(id),
  nombre text not null,
  rol text not null default 'comercial' check (rol in ('admin','comercial','editor')),
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create table categorias (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references categorias(id),
  nombre text not null,
  slug text not null unique,
  descripcion text,
  imagen_url text,
  orden integer not null default 0,
  destacada boolean not null default false,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

create table productos (
  id uuid primary key default gen_random_uuid(),
  categoria_id uuid references categorias(id),
  nombre text not null,
  slug text not null unique,
  marca text,
  sku text,
  descripcion_corta text,
  descripcion text,
  especificaciones jsonb not null default '{}',
  imagenes jsonb not null default '[]',            -- [{alt,url,origen,provisional}]
  imagenes_referencia jsonb not null default '[]', -- URLs de referencia (no publicar sin autorización)
  ficha_tecnica_url text,
  ficha_autorizada boolean not null default false,
  imagenes_autorizadas boolean not null default false,
  fuente_url text,
  destacado boolean not null default false,
  activo boolean not null default true,            -- false = oculto en la web pública
  seo_titulo text,
  seo_descripcion text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table variantes (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references productos(id),
  nombre text not null,
  sku text,
  atributos jsonb not null default '{}',
  activa boolean not null default true
);

create table empresas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  rut text,
  region text,
  comuna text,
  cliente_confirmado boolean not null default false,
  created_at timestamptz not null default now()
);

create table contactos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid references empresas(id),
  nombre text not null,
  email citext not null unique,
  telefono text,
  acepta_comunicaciones boolean not null default false,
  acepta_comunicaciones_at timestamptz,
  created_at timestamptz not null default now()
);

create table cotizaciones (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('PR-' || to_char(now(),'YYYY') || '-' || nextval('cotizacion_numero_seq')),
  idempotency_key text unique,
  contacto_id uuid not null references contactos(id),
  empresa_id uuid references empresas(id),
  estado text not null default 'nueva' check (estado in ('nueva','contactado','cotizacion_enviada','en_negociacion','ganada','perdida','cerrada_sin_respuesta')),
  origen text not null default 'web' check (origen in ('web','whatsapp','telefono','correo','otro')),
  region text, comuna text, comentarios text,
  consentimiento_respuesta boolean not null default false,
  consentimiento_comercial boolean not null default false,
  responsable_id uuid references auth.users(id),
  ganada_confirmada_por uuid references auth.users(id),
  ganada_confirmada_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  tipo text not null default 'cotizacion' check (tipo in ('cotizacion','contacto')),
  pagina_origen text, pagina_aterrizaje text, referrer text,
  utm_source text, utm_medium text, utm_campaign text, utm_term text, utm_content text,
  observaciones text
);

create table cotizacion_items (
  id uuid primary key default gen_random_uuid(),
  cotizacion_id uuid not null references cotizaciones(id),
  producto_id uuid references productos(id),
  variante_id uuid references variantes(id),
  nombre_producto text not null,
  sku text,
  cantidad integer not null check (cantidad > 0 and cantidad <= 1000000),
  notas text,
  talla text
);

create table actividades (
  id uuid primary key default gen_random_uuid(),
  cotizacion_id uuid references cotizaciones(id),
  contacto_id uuid references contactos(id),
  tipo text not null check (tipo in ('nota','llamada','correo','whatsapp','reunion','cambio_estado','sistema')),
  detalle text not null,
  autor_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table notificaciones (
  id uuid primary key default gen_random_uuid(),
  cotizacion_id uuid references cotizaciones(id),
  tipo text not null default 'nueva_cotizacion',
  destinatario text not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','enviada','fallida')),
  intentos integer not null default 0,
  ultimo_error text,
  proveedor_id text,
  created_at timestamptz not null default now(),
  enviada_at timestamptz
);

create table testimonios (
  id uuid primary key default gen_random_uuid(),
  autor text not null, empresa text, comentario text not null,
  estrellas integer not null check (estrellas between 1 and 5),
  autorizado boolean not null default false,
  publicado boolean not null default false,
  created_at timestamptz not null default now()
);

create table blog_categorias (
  id uuid primary key default gen_random_uuid(),
  nombre text not null, slug text not null unique
);

create table articulos (
  id uuid primary key default gen_random_uuid(),
  categoria_id uuid references blog_categorias(id),
  titulo text not null, slug text not null unique, extracto text,
  contenido text not null default '', imagen_url text,
  autor text not null default 'Equipo Prisma 360',
  estado text not null default 'borrador' check (estado in ('borrador','publicado')),
  publicado_at timestamptz, seo_titulo text, seo_descripcion text,
  productos_relacionados uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table configuracion (
  clave text primary key,   -- 'public.*' es legible por el público; 'privado.*' solo por staff
  valor jsonb not null,
  descripcion text,
  updated_at timestamptz not null default now()
);

-- Funciones -----------------------------------------------------------------
create or replace function public.is_staff() returns boolean
 language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from admin_profiles where user_id = auth.uid() and activo);
$$;

create or replace function public.is_admin() returns boolean
 language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from admin_profiles where user_id = auth.uid() and activo and rol = 'admin');
$$;

create or replace function public.crear_cotizacion(payload jsonb) returns jsonb
 language plpgsql security definer set search_path to 'public' as $function$
declare
  v_key text := payload->>'idempotency_key';
  v_existente record;
  v_empresa uuid; v_contacto uuid; v_cot record; v_item jsonb;
  v_email text := lower(trim(payload->'contacto'->>'email'));
  v_rut text := nullif(trim(payload->'contacto'->>'rut'),'');
  v_tipo text := case when payload->>'tipo' = 'contacto' then 'contacto' else 'cotizacion' end;
begin
  select id, numero into v_existente from cotizaciones where idempotency_key = v_key;
  if found then
    return jsonb_build_object('id', v_existente.id, 'numero', v_existente.numero, 'duplicada', true);
  end if;

  if coalesce(payload->'contacto'->>'empresa','') <> '' then
    if v_rut is not null then select id into v_empresa from empresas where rut = v_rut; end if;
    if v_empresa is null then
      select id into v_empresa from empresas where lower(nombre) = lower(trim(payload->'contacto'->>'empresa')) limit 1;
    end if;
    if v_empresa is null then
      insert into empresas(nombre, rut, region, comuna)
      values (trim(payload->'contacto'->>'empresa'), v_rut, payload->>'region', payload->>'comuna')
      returning id into v_empresa;
    end if;
  end if;

  -- Los datos de cotización NO se usan para marketing: acepta_comunicaciones solo cambia con una autorización independiente.
  insert into contactos(empresa_id, nombre, email, telefono, acepta_comunicaciones, acepta_comunicaciones_at)
  values (v_empresa, trim(payload->'contacto'->>'nombre'), v_email, payload->'contacto'->>'telefono',
          coalesce((payload->>'consentimiento_comercial')::boolean,false),
          case when coalesce((payload->>'consentimiento_comercial')::boolean,false) then now() end)
  on conflict (email) do update set
    nombre = excluded.nombre,
    telefono = coalesce(excluded.telefono, contactos.telefono),
    empresa_id = coalesce(excluded.empresa_id, contactos.empresa_id),
    acepta_comunicaciones = contactos.acepta_comunicaciones or excluded.acepta_comunicaciones
  returning id into v_contacto;

  insert into cotizaciones(idempotency_key, contacto_id, empresa_id, origen, tipo, region, comuna, comentarios,
                           consentimiento_respuesta, consentimiento_comercial,
                           pagina_origen, pagina_aterrizaje, referrer, utm_source, utm_medium, utm_campaign, utm_term, utm_content)
  values (v_key, v_contacto, v_empresa, coalesce(payload->>'origen','web'), v_tipo, payload->>'region', payload->>'comuna',
          payload->>'comentarios', coalesce((payload->>'consentimiento_respuesta')::boolean,false),
          coalesce((payload->>'consentimiento_comercial')::boolean,false),
          left(payload->>'pagina_origen',500), left(payload->>'pagina_aterrizaje',500), left(payload->>'referrer',500),
          left(payload->>'utm_source',200), left(payload->>'utm_medium',200), left(payload->>'utm_campaign',200),
          left(payload->>'utm_term',200), left(payload->>'utm_content',200))
  returning id, numero into v_cot;

  for v_item in select * from jsonb_array_elements(coalesce(payload->'items','[]'::jsonb)) loop
    insert into cotizacion_items(cotizacion_id, producto_id, nombre_producto, sku, cantidad, notas, talla)
    values (v_cot.id, nullif(v_item->>'producto_id','')::uuid, v_item->>'nombre', v_item->>'sku',
            (v_item->>'cantidad')::int, v_item->>'notas', nullif(left(v_item->>'talla',40),''));
  end loop;

  insert into actividades(cotizacion_id, contacto_id, tipo, detalle)
  values (v_cot.id, v_contacto, 'sistema', 'Solicitud recibida desde el sitio web');

  insert into notificaciones(cotizacion_id, destinatario)
  values (v_cot.id, coalesce(payload->>'destinatario',''));

  return jsonb_build_object('id', v_cot.id, 'numero', v_cot.numero, 'duplicada', false);
end $function$;


-- Row Level Security
alter table public.admin_profiles enable row level security;
alter table public.categorias enable row level security;
create policy staff_all on public.categorias for all using (public.is_staff()) with check (public.is_staff());
alter table public.productos enable row level security;
create policy staff_all on public.productos for all using (public.is_staff()) with check (public.is_staff());
alter table public.variantes enable row level security;
create policy staff_all on public.variantes for all using (public.is_staff()) with check (public.is_staff());
alter table public.empresas enable row level security;
create policy staff_all on public.empresas for all using (public.is_staff()) with check (public.is_staff());
alter table public.contactos enable row level security;
create policy staff_all on public.contactos for all using (public.is_staff()) with check (public.is_staff());
alter table public.cotizaciones enable row level security;
create policy staff_all on public.cotizaciones for all using (public.is_staff()) with check (public.is_staff());
alter table public.cotizacion_items enable row level security;
create policy staff_all on public.cotizacion_items for all using (public.is_staff()) with check (public.is_staff());
alter table public.actividades enable row level security;
create policy staff_all on public.actividades for all using (public.is_staff()) with check (public.is_staff());
alter table public.notificaciones enable row level security;
create policy staff_all on public.notificaciones for all using (public.is_staff()) with check (public.is_staff());
alter table public.testimonios enable row level security;
create policy staff_all on public.testimonios for all using (public.is_staff()) with check (public.is_staff());
alter table public.blog_categorias enable row level security;
create policy staff_all on public.blog_categorias for all using (public.is_staff()) with check (public.is_staff());
alter table public.articulos enable row level security;
create policy staff_all on public.articulos for all using (public.is_staff()) with check (public.is_staff());
alter table public.configuracion enable row level security;
create policy staff_all on public.configuracion for all using (public.is_staff()) with check (public.is_staff());
create policy pub_categorias on public.categorias for select using (activa or public.is_staff());
create policy pub_productos on public.productos for select using (activo or public.is_staff());
create policy pub_variantes on public.variantes for select using (activa or public.is_staff());
create policy pub_testimonios on public.testimonios for select using ((publicado and autorizado) or public.is_staff());
create policy pub_blog_categorias on public.blog_categorias for select using (true);
create policy pub_articulos on public.articulos for select using ((estado = 'publicado' and publicado_at <= now()) or public.is_staff());
create policy pub_configuracion on public.configuracion for select using (clave like 'public.%' or public.is_staff());
create policy admin_profiles_admin on public.admin_profiles for all using (public.is_admin()) with check (public.is_admin());
create policy own_profile on public.admin_profiles for select using (user_id = auth.uid() or public.is_admin());

-- Función pública con límites de uso: el sitio la llama con la clave pública; crear_cotizacion queda cerrada al público.
create or replace function public.solicitud_publica(payload jsonb) returns jsonb
 language plpgsql security definer set search_path to 'public' as $$
declare v_email text := lower(trim(payload->'contacto'->>'email'));
begin
  if length(coalesce(payload->'contacto'->>'nombre','')) < 3 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'
     or length(coalesce(payload->>'comentarios','')) < 5 or length(coalesce(payload->>'comentarios','')) > 3000
     or coalesce((payload->>'consentimiento_respuesta')::boolean,false) is not true
     or length(coalesce(payload->>'idempotency_key','')) < 8
     or jsonb_array_length(coalesce(payload->'items','[]'::jsonb)) > 60 then
    raise exception 'solicitud_invalida';
  end if;
  if (select count(*) from cotizaciones c join contactos k on k.id = c.contacto_id where k.email = v_email and c.created_at > now() - interval '1 hour') >= 5
     or (select count(*) from cotizaciones where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'limite_excedido';
  end if;
  return public.crear_cotizacion(payload);
end $$;

-- Registra el resultado del aviso por correo (solo notificaciones pendientes recientes; las ids no son adivinables).
create or replace function public.marcar_notificacion(p_cotizacion uuid, p_estado text, p_proveedor text, p_destinatario text, p_error text)
 returns void language sql security definer set search_path to 'public' as $$
  update notificaciones set estado = case when p_estado = 'enviada' then 'enviada' else 'pendiente' end,
    enviada_at = case when p_estado = 'enviada' then now() end, intentos = intentos + 1,
    proveedor_id = p_proveedor, destinatario = coalesce(nullif(p_destinatario,''), destinatario), ultimo_error = left(p_error, 300)
  where cotizacion_id = p_cotizacion and estado = 'pendiente' and created_at > now() - interval '2 hours';
$$;

-- Permisos
revoke all on function public.crear_cotizacion(jsonb) from public, anon, authenticated;
revoke all on function public.solicitud_publica(jsonb) from public;
revoke all on function public.marcar_notificacion(uuid,text,text,text,text) from public;
grant execute on function public.solicitud_publica(jsonb), public.marcar_notificacion(uuid,text,text,text,text) to anon, authenticated;
grant execute on function public.is_staff(), public.is_admin() to anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.categorias, public.productos, public.variantes, public.testimonios, public.blog_categorias, public.articulos, public.configuracion to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Almacenamiento de fotos
insert into storage.buckets (id, name, public) values ('media','media',true) on conflict (id) do nothing;
create policy media_read on storage.objects for select using (bucket_id = 'media');
create policy media_staff_write on storage.objects for all using (bucket_id = 'media' and public.is_staff()) with check (bucket_id = 'media' and public.is_staff());
