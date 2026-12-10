-- =====================================================================
-- ShopEase - Proyecto 4: Plataforma de comercio electronico
-- Script SQL: creacion de tablas (3FN) y datos de prueba
-- Base de datos: PostgreSQL (Supabase)
-- =====================================================================

CREATE TABLE IF NOT EXISTS roles (
    id_rol SERIAL PRIMARY KEY,
    nombre VARCHAR(30) UNIQUE NOT NULL,
    descripcion VARCHAR(150)
);

CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario SERIAL PRIMARY KEY,
    id_rol INT NOT NULL REFERENCES roles(id_rol),
    email VARCHAR(120) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clientes (
    id_cliente SERIAL PRIMARY KEY,
    id_usuario INT UNIQUE NOT NULL REFERENCES usuarios(id_usuario) ON DELETE CASCADE,
    nombre VARCHAR(80) NOT NULL,
    apellido VARCHAR(80) NOT NULL,
    telefono VARCHAR(20),
    direccion TEXT NOT NULL,
    ciudad VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS categorias (
    id_categoria SERIAL PRIMARY KEY,
    nombre VARCHAR(80) UNIQUE NOT NULL,
    descripcion TEXT,
    activa BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS productos (
    id_producto SERIAL PRIMARY KEY,
    id_categoria INT NOT NULL REFERENCES categorias(id_categoria),
    sku VARCHAR(40) UNIQUE NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    descripcion TEXT,
    precio NUMERIC(10, 2) NOT NULL CHECK (precio >= 0),
    stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
    imagen_url TEXT,
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cupones (
    id_cupon SERIAL PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    tipo_descuento VARCHAR(15) NOT NULL CHECK (tipo_descuento IN ('PORCENTAJE', 'MONTO_FIJO')),
    valor NUMERIC(10, 2) NOT NULL CHECK (valor > 0),
    fecha_expiracion DATE NOT NULL,
    usos_maximos INT NOT NULL DEFAULT 100,
    usos_actuales INT NOT NULL DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS carritos (
    id_carrito SERIAL PRIMARY KEY,
    id_cliente INT UNIQUE NOT NULL REFERENCES clientes(id_cliente) ON DELETE CASCADE,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS detalle_carritos (
    id_detalle_carrito SERIAL PRIMARY KEY,
    id_carrito INT NOT NULL REFERENCES carritos(id_carrito) ON DELETE CASCADE,
    id_producto INT NOT NULL REFERENCES productos(id_producto),
    cantidad INT NOT NULL CHECK (cantidad > 0),
    UNIQUE (id_carrito, id_producto)
);

CREATE TABLE IF NOT EXISTS pedidos (
    id_pedido SERIAL PRIMARY KEY,
    id_cliente INT NOT NULL REFERENCES clientes(id_cliente),
    id_cupon INT NULL REFERENCES cupones(id_cupon),
    subtotal NUMERIC(10, 2) NOT NULL,
    descuento NUMERIC(10, 2) NOT NULL DEFAULT 0,
    impuesto NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total NUMERIC(10, 2) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'PAGADO'
        CHECK (estado IN ('PENDIENTE', 'PAGADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO')),
    direccion_envio TEXT NOT NULL,
    fecha_pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS detalle_pedidos (
    id_detalle_pedido SERIAL PRIMARY KEY,
    id_pedido INT NOT NULL REFERENCES pedidos(id_pedido) ON DELETE CASCADE,
    id_producto INT NOT NULL REFERENCES productos(id_producto),
    cantidad INT NOT NULL CHECK (cantidad > 0),
    precio_unitario NUMERIC(10, 2) NOT NULL,
    subtotal NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS pagos (
    id_pago SERIAL PRIMARY KEY,
    id_pedido INT UNIQUE NOT NULL REFERENCES pedidos(id_pedido),
    metodo_pago VARCHAR(30) NOT NULL CHECK (metodo_pago IN ('TARJETA', 'TRANSFERENCIA', 'BILLETERA')),
    referencia_transaccion VARCHAR(80) UNIQUE NOT NULL,
    monto NUMERIC(10, 2) NOT NULL,
    estado_pago VARCHAR(20) NOT NULL DEFAULT 'APROBADO',
    fecha_pago TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bitacora (
    id_bitacora SERIAL PRIMARY KEY,
    id_usuario INT NULL REFERENCES usuarios(id_usuario),
    accion VARCHAR(50) NOT NULL,
    tabla_afectada VARCHAR(50) NOT NULL,
    descripcion TEXT NOT NULL,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO roles (nombre, descripcion) VALUES
('ADMIN', 'Administrador total del sistema'),
('GESTOR', 'Gestor de catálogo e inventario'),
('CLIENTE', 'Comprador registrado')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO categorias (nombre, descripcion) VALUES
('Electrónica', 'Dispositivos, audio y accesorios tecnológicos'),
('Moda', 'Ropa, calzado y accesorios'),
('Hogar', 'Artículos para el hogar y oficina')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO productos (id_categoria, sku, nombre, descripcion, precio, stock, imagen_url) VALUES
(1, 'ELEC-001', 'Reloj Inteligente Serie 8', 'Smartwatch con monitor cardíaco y GPS', 199.99, 25, 'https://placehold.co/600x600?text=Smartwatch'),
(1, 'ELEC-002', 'Audífonos Inalámbricos Pro', 'Cancelación activa de ruido', 89.99, 40, 'https://placehold.co/600x600?text=Audifonos'),
(2, 'MODA-001', 'Mochila Ergonómica', 'Compartimento acolchado para laptop 15.6', 49.99, 15, 'https://placehold.co/600x600?text=Mochila'),
(3, 'HOG-001', 'Lámpara LED Escritorio', 'Control táctil con 3 tonos de luz', 34.50, 4, 'https://placehold.co/600x600?text=Lampara')
ON CONFLICT (sku) DO NOTHING;

INSERT INTO cupones (codigo, tipo_descuento, valor, fecha_expiracion, usos_maximos) VALUES
('BIENVENIDO10', 'PORCENTAJE', 10.00, '2027-12-31', 500),
('DESCUENTO20', 'MONTO_FIJO', 20.00, '2027-12-31', 100)
ON CONFLICT (codigo) DO NOTHING;


-- ---------------------------------------------------------------------
-- Usuarios de prueba (contrasena de las tres cuentas: Password123)
-- ---------------------------------------------------------------------
INSERT INTO usuarios (id_rol, email, password_hash) VALUES
((SELECT id_rol FROM roles WHERE nombre = 'ADMIN'),   'admin@tienda.com',   '$2b$10$eudWP2m91sYQxGGpntHmV.U2NqAYQsepyflpBdgNfaqarP6L.qxGS'),
((SELECT id_rol FROM roles WHERE nombre = 'GESTOR'),  'gestor@tienda.com',  '$2b$10$eudWP2m91sYQxGGpntHmV.U2NqAYQsepyflpBdgNfaqarP6L.qxGS'),
((SELECT id_rol FROM roles WHERE nombre = 'CLIENTE'), 'cliente@tienda.com', '$2b$10$eudWP2m91sYQxGGpntHmV.U2NqAYQsepyflpBdgNfaqarP6L.qxGS')
ON CONFLICT (email) DO NOTHING;

INSERT INTO clientes (id_usuario, nombre, apellido, telefono, direccion, ciudad)
SELECT id_usuario, 'Juan', 'Perez', '9988-7766', 'Barrio El Centro', 'Tegucigalpa'
FROM usuarios WHERE email = 'cliente@tienda.com'
ON CONFLICT (id_usuario) DO NOTHING;

INSERT INTO carritos (id_cliente)
SELECT c.id_cliente FROM clientes c
INNER JOIN usuarios u ON c.id_usuario = u.id_usuario
WHERE u.email = 'cliente@tienda.com'
ON CONFLICT (id_cliente) DO NOTHING;
