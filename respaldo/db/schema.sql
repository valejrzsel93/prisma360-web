-- Prisma 360 · esquema de Supabase (proyecto prisma360-web, ref fvhxeatxfdkqszzapypx)
-- Reconstruido el 2026-12-14 desde information_schema, pg_policies y pg_proc.
-- Migraciones aplicadas: 20261123145359 prisma360_esquema_inicial,
--   20261123150710 prisma360_permisos_api, 20261201232601 prisma360_captacion_comercial.
-- Es documentación de recuperación: NO ejecutar sobre el proyecto de producción existente.
-- Extensiones usadas: pgcrypto/gen_random_uuid, citext.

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

-- Row Level Security --------------------------------------------------------
-- Todas las tablas tienen RLS activo. Política "staff_all" (ALL, is_staff()) en: empresas, contactos,
-- actividades, notificaciones, categorias, productos, variantes, testimonios, blog_categorias, articulos,
-- configuracion, cotizaciones, cotizacion_items. admin_profiles: ALL con is_admin(); SELECT propio o admin.
-- Lectura pública:
--   categorias:      activa OR is_staff()
--   productos:       activo OR is_staff()            -- los productos ocultos (activo=false) no salen al público
--   variantes:       activa OR is_staff()
--   testimonios:     (publicado AND autorizado) OR is_staff()
--   blog_categorias: true
--   articulos:       (estado='publicado' AND publicado_at <= now()) OR is_staff()
--   configuracion:   clave LIKE 'public.%' OR is_staff()
-- Cotizaciones: el público no inserta directo; usa la función crear_cotizacion(payload) (SECURITY DEFINER).
-- Storage: bucket público "media"; media_read (SELECT público); media_staff_write (ALL con is_staff()).
