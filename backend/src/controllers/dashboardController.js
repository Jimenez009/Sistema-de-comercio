import pool from '../config/db.js';

export const obtenerResumenDashboard = async (req, res, next) => {
  try {
    // 1. Indicadores KPI
    const ventasRes = await pool.query(`
      SELECT COALESCE(SUM(total), 0) AS ventas_totales,
             COUNT(*) AS total_pedidos
      FROM pedidos
      WHERE estado != 'CANCELADO'
    `);

    const clientesRes = await pool.query('SELECT COUNT(*) AS total_clientes FROM clientes');

    const stockRes = await pool.query(
      'SELECT COUNT(*) AS bajo_stock FROM productos WHERE activo = TRUE AND stock <= 5'
    );

    // 2. Gráfico 1: Ventas mensuales
    const mensualesRes = await pool.query(`
      SELECT TO_CHAR(fecha_pedido, 'YYYY-MM') AS mes,
             COALESCE(SUM(total), 0) AS total_ventas,
             COUNT(*) AS cantidad_pedidos
      FROM pedidos
      WHERE estado != 'CANCELADO'
      GROUP BY TO_CHAR(fecha_pedido, 'YYYY-MM')
      ORDER BY mes ASC
      LIMIT 12
    `);

    // 3. Gráfico 2: Top 5 productos más vendidos
    const topProductosRes = await pool.query(`
      SELECT pr.nombre,
             SUM(dp.cantidad) AS unidades_vendidas,
             COALESCE(SUM(dp.subtotal), 0) AS ingresos
      FROM detalle_pedidos dp
      JOIN productos pr ON dp.id_producto = pr.id_producto
      JOIN pedidos p ON dp.id_pedido = p.id_pedido
      WHERE p.estado != 'CANCELADO'
      GROUP BY pr.id_producto, pr.nombre
      ORDER BY unidades_vendidas DESC
      LIMIT 5
    `);

    // 4. Gráfico 3: Ingresos por categoría
    const categoriasRes = await pool.query(`
      SELECT c.nombre AS categoria,
             COALESCE(SUM(dp.subtotal), 0) AS ingresos
      FROM detalle_pedidos dp
      JOIN productos pr ON dp.id_producto = pr.id_producto
      JOIN categorias c ON pr.id_categoria = c.id_categoria
      JOIN pedidos p ON dp.id_pedido = p.id_pedido
      WHERE p.estado != 'CANCELADO'
      GROUP BY c.id_categoria, c.nombre
      ORDER BY ingresos DESC
    `);

    res.json({
      kpis: {
        ventasTotales: parseFloat(ventasRes.rows[0].ventas_totales),
        totalPedidos: parseInt(ventasRes.rows[0].total_pedidos, 10),
        totalClientes: parseInt(clientesRes.rows[0].total_clientes, 10),
        productosBajoStock: parseInt(stockRes.rows[0].bajo_stock, 10),
      },
      graficos: {
        ventasMensuales: mensualesRes.rows,
        topProductos: topProductosRes.rows,
        ingresosPorCategoria: categoriasRes.rows,
      },
    });
  } catch (error) {
    next(error);
  }
};