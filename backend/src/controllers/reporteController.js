import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import pool from '../config/db.js';
import { registrarBitacora } from '../utils/bitacora.js';

const consultarVentas = async () => {
  const res = await pool.query(`
    SELECT p.id_pedido,
           TO_CHAR(p.fecha_pedido, 'YYYY-MM-DD HH24:MI') AS fecha,
           c.nombre || ' ' || c.apellido AS cliente,
           p.subtotal,
           p.descuento,
           p.impuesto,
           p.total,
           p.estado
    FROM pedidos p
    JOIN clientes c ON p.id_cliente = c.id_cliente
    ORDER BY p.fecha_pedido DESC
  `);
  return res.rows;
};

export const generarReporteVentasPDF = async (req, res, next) => {
  try {
    const ventas = await consultarVentas();
    const totalGeneral = ventas
      .filter((v) => v.estado !== 'CANCELADO')
      .reduce((acc, v) => acc + parseFloat(v.total), 0);

    await registrarBitacora(req.usuario.idUsuario, 'EXPORTAR_PDF', 'pedidos', 'Descarga de reporte de ventas en PDF');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="reporte_ventas.pdf"');

    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    doc.pipe(res);

    doc.fontSize(18).text('Reporte General de Ventas - E-Commerce', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#555555').text(`Generado el: ${new Date().toLocaleString('es-HN')}`, { align: 'center' });
    doc.moveDown(1.5);

    doc.fillColor('#000000').fontSize(12).text(`Total de pedidos registrados: ${ventas.length}`);
    doc.text(`Ingresos netos (no cancelados): $${totalGeneral.toFixed(2)}`);
    doc.moveDown(1);

    if (ventas.length === 0) {
      doc.fontSize(11).text('No hay pedidos registrados en el sistema todavía.');
    } else {
      ventas.forEach((v) => {
        doc
          .fontSize(10)
          .text(
            `Pedido #${v.id_pedido} | ${v.fecha} | Cliente: ${v.cliente} | Estado: ${v.estado} | Total: $${parseFloat(v.total).toFixed(2)}`
          );
        doc.moveDown(0.3);
      });
    }

    doc.end();
  } catch (error) {
    next(error);
  }
};

export const generarReporteVentasExcel = async (req, res, next) => {
  try {
    const ventas = await consultarVentas();

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Reporte de Ventas');

    sheet.columns = [
      { header: 'ID Pedido', key: 'id_pedido', width: 12 },
      { header: 'Fecha', key: 'fecha', width: 20 },
      { header: 'Cliente', key: 'cliente', width: 28 },
      { header: 'Subtotal ($)', key: 'subtotal', width: 15 },
      { header: 'Descuento ($)', key: 'descuento', width: 15 },
      { header: 'Impuesto ($)', key: 'impuesto', width: 15 },
      { header: 'Total ($)', key: 'total', width: 15 },
      { header: 'Estado', key: 'estado', width: 15 },
    ];

    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E3A8A' },
    };

    ventas.forEach((v) => {
      sheet.addRow({
        id_pedido: v.id_pedido,
        fecha: v.fecha,
        cliente: v.cliente,
        subtotal: parseFloat(v.subtotal),
        descuento: parseFloat(v.descuento),
        impuesto: parseFloat(v.impuesto),
        total: parseFloat(v.total),
        estado: v.estado,
      });
    });

    await registrarBitacora(req.usuario.idUsuario, 'EXPORTAR_EXCEL', 'pedidos', 'Descarga de reporte de ventas en Excel');

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="reporte_ventas.xlsx"');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
};