-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

--entregable script sql

CREATE TABLE public.roles (
  id_rol integer NOT NULL DEFAULT nextval('roles_id_rol_seq'::regclass),
  nombre character varying NOT NULL UNIQUE,
  descripcion character varying,
  CONSTRAINT roles_pkey PRIMARY KEY (id_rol)
);
CREATE TABLE public.usuarios (
  id_usuario integer NOT NULL DEFAULT nextval('usuarios_id_usuario_seq'::regclass),
  id_rol integer NOT NULL,
  email character varying NOT NULL UNIQUE,
  password_hash character varying NOT NULL,
  activo boolean DEFAULT true,
  creado_en timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT usuarios_pkey PRIMARY KEY (id_usuario),
  CONSTRAINT usuarios_id_rol_fkey FOREIGN KEY (id_rol) REFERENCES public.roles(id_rol)
);
CREATE TABLE public.clientes (
  id_cliente integer NOT NULL DEFAULT nextval('clientes_id_cliente_seq'::regclass),
  id_usuario integer NOT NULL UNIQUE,
  nombre character varying NOT NULL,
  apellido character varying NOT NULL,
  telefono character varying,
  direccion text NOT NULL,
  ciudad character varying NOT NULL,
  CONSTRAINT clientes_pkey PRIMARY KEY (id_cliente),
  CONSTRAINT clientes_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuarios(id_usuario)
);
CREATE TABLE public.categorias (
  id_categoria integer NOT NULL DEFAULT nextval('categorias_id_categoria_seq'::regclass),
  nombre character varying NOT NULL UNIQUE,
  descripcion text,
  activa boolean DEFAULT true,
  CONSTRAINT categorias_pkey PRIMARY KEY (id_categoria)
);
CREATE TABLE public.productos (
  id_producto integer NOT NULL DEFAULT nextval('productos_id_producto_seq'::regclass),
  id_categoria integer NOT NULL,
  sku character varying NOT NULL UNIQUE,
  nombre character varying NOT NULL,
  descripcion text,
  precio numeric NOT NULL CHECK (precio >= 0::numeric),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  imagen_url text,
  activo boolean DEFAULT true,
  creado_en timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT productos_pkey PRIMARY KEY (id_producto),
  CONSTRAINT productos_id_categoria_fkey FOREIGN KEY (id_categoria) REFERENCES public.categorias(id_categoria)
);
CREATE TABLE public.cupones (
  id_cupon integer NOT NULL DEFAULT nextval('cupones_id_cupon_seq'::regclass),
  codigo character varying NOT NULL UNIQUE,
  tipo_descuento character varying NOT NULL CHECK (tipo_descuento::text = ANY (ARRAY['PORCENTAJE'::character varying, 'MONTO_FIJO'::character varying]::text[])),
  valor numeric NOT NULL CHECK (valor > 0::numeric),
  fecha_expiracion date NOT NULL,
  usos_maximos integer NOT NULL DEFAULT 100,
  usos_actuales integer NOT NULL DEFAULT 0,
  activo boolean DEFAULT true,
  CONSTRAINT cupones_pkey PRIMARY KEY (id_cupon)
);
CREATE TABLE public.carritos (
  id_carrito integer NOT NULL DEFAULT nextval('carritos_id_carrito_seq'::regclass),
  id_cliente integer NOT NULL UNIQUE,
  actualizado_en timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT carritos_pkey PRIMARY KEY (id_carrito),
  CONSTRAINT carritos_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.clientes(id_cliente)
);
CREATE TABLE public.detalle_carritos (
  id_detalle_carrito integer NOT NULL DEFAULT nextval('detalle_carritos_id_detalle_carrito_seq'::regclass),
  id_carrito integer NOT NULL,
  id_producto integer NOT NULL,
  cantidad integer NOT NULL CHECK (cantidad > 0),
  CONSTRAINT detalle_carritos_pkey PRIMARY KEY (id_detalle_carrito),
  CONSTRAINT detalle_carritos_id_carrito_fkey FOREIGN KEY (id_carrito) REFERENCES public.carritos(id_carrito),
  CONSTRAINT detalle_carritos_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.productos(id_producto)
);
CREATE TABLE public.pedidos (
  id_pedido integer NOT NULL DEFAULT nextval('pedidos_id_pedido_seq'::regclass),
  id_cliente integer NOT NULL,
  id_cupon integer,
  subtotal numeric NOT NULL,
  descuento numeric NOT NULL DEFAULT 0,
  impuesto numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL,
  estado character varying NOT NULL DEFAULT 'PAGADO'::character varying CHECK (estado::text = ANY (ARRAY['PENDIENTE'::character varying, 'PAGADO'::character varying, 'ENVIADO'::character varying, 'ENTREGADO'::character varying, 'CANCELADO'::character varying]::text[])),
  direccion_envio text NOT NULL,
  fecha_pedido timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pedidos_pkey PRIMARY KEY (id_pedido),
  CONSTRAINT pedidos_id_cliente_fkey FOREIGN KEY (id_cliente) REFERENCES public.clientes(id_cliente),
  CONSTRAINT pedidos_id_cupon_fkey FOREIGN KEY (id_cupon) REFERENCES public.cupones(id_cupon)
);
CREATE TABLE public.detalle_pedidos (
  id_detalle_pedido integer NOT NULL DEFAULT nextval('detalle_pedidos_id_detalle_pedido_seq'::regclass),
  id_pedido integer NOT NULL,
  id_producto integer NOT NULL,
  cantidad integer NOT NULL CHECK (cantidad > 0),
  precio_unitario numeric NOT NULL,
  subtotal numeric NOT NULL,
  CONSTRAINT detalle_pedidos_pkey PRIMARY KEY (id_detalle_pedido),
  CONSTRAINT detalle_pedidos_id_pedido_fkey FOREIGN KEY (id_pedido) REFERENCES public.pedidos(id_pedido),
  CONSTRAINT detalle_pedidos_id_producto_fkey FOREIGN KEY (id_producto) REFERENCES public.productos(id_producto)
);
CREATE TABLE public.pagos (
  id_pago integer NOT NULL DEFAULT nextval('pagos_id_pago_seq'::regclass),
  id_pedido integer NOT NULL UNIQUE,
  metodo_pago character varying NOT NULL CHECK (metodo_pago::text = ANY (ARRAY['TARJETA'::character varying, 'TRANSFERENCIA'::character varying, 'BILLETERA'::character varying]::text[])),
  referencia_transaccion character varying NOT NULL UNIQUE,
  monto numeric NOT NULL,
  estado_pago character varying NOT NULL DEFAULT 'APROBADO'::character varying,
  fecha_pago timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pagos_pkey PRIMARY KEY (id_pago),
  CONSTRAINT pagos_id_pedido_fkey FOREIGN KEY (id_pedido) REFERENCES public.pedidos(id_pedido)
);
CREATE TABLE public.bitacora (
  id_bitacora integer NOT NULL DEFAULT nextval('bitacora_id_bitacora_seq'::regclass),
  id_usuario integer,
  accion character varying NOT NULL,
  tabla_afectada character varying NOT NULL,
  descripcion text NOT NULL,
  fecha timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT bitacora_pkey PRIMARY KEY (id_bitacora),
  CONSTRAINT bitacora_id_usuario_fkey FOREIGN KEY (id_usuario) REFERENCES public.usuarios(id_usuario)
);