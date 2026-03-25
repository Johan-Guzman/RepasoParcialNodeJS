import { Request, Response } from 'express';
import * as saleService from '../services/sale.service';
import { createSaleSchema, updateSaleStatusSchema } from '../schemas/sale.schema';

/**
 * Interfaz extendida del Request para incluir datos del usuario y empleado
 * que inyectan los middlewares auth e isEmployee.
 */
interface AuthRequest extends Request {
  user?: { id: string; role: string };
  employee?: { id: string };
}

/**
 * TODO 4 IMPLEMENTADO — POST /api/sales
 * Controlador para crear una nueva venta.
 *
 * Flujo:
 * 1. Valida el body con Zod (createSaleSchema).
 * 2. Extrae el employeeId desde req.employee.id (inyectado por isEmployee middleware).
 * 3. Llama al servicio con el ID del empleado y los datos validados.
 * 4. Responde 201 con la venta creada, o 400 si hay error.
 *
 * CORRECCIÓN: El controlador original estaba leyendo req.params.id (el ID de la ruta)
 * en lugar de req.employee.id (el empleado autenticado), y además pasaba el body
 * sin validar al servicio.
 */
export const createSale = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Paso 1: Validar el body con el schema de Zod
    const parsed = createSaleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    // Paso 2: El empleado vendedor viene del middleware isEmployee, no del body
    const employeeId = req.employee?.id;
    if (!employeeId) {
      res.status(400).json({ error: 'No se pudo identificar al empleado vendedor' });
      return;
    }

    // Paso 3: Delegar la lógica de negocio al servicio
    const sale = await saleService.createSale(employeeId, parsed.data);

    // Paso 4: Responder con la venta creada
    res.status(201).json(sale);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al crear la venta';
    res.status(400).json({ error: message });
  }
};

/**
 * GET /api/sales
 * Lista todas las ventas del sistema. Requiere rol admin.
 */
export const getAllSales = async (_req: Request, res: Response): Promise<void> => {
  try {
    const sales = await saleService.getAllSales();
    res.status(200).json(sales);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al obtener ventas';
    res.status(500).json({ error: message });
  }
};

/**
 * GET /api/sales/:id
 * Obtiene una venta por su ID. Acceso: Employee o Admin.
 */
export const getSaleById = async (req: Request, res: Response): Promise<void> => {
  try {
    const sale = await saleService.getSaleById(req.params.id);
    res.status(200).json(sale);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Venta no encontrada';
    res.status(404).json({ error: message });
  }
};

/**
 * TODO 5 IMPLEMENTADO — PATCH /api/sales/:id/status
 * Controlador para actualizar el estado de una venta. Solo admin.
 *
 * Flujo:
 * 1. Valida el body con updateSaleStatusSchema.
 * 2. Toma el ID de la venta desde req.params.id.
 * 3. Llama al servicio para actualizar el estado.
 * 4. Responde 200 con la venta actualizada.
 */
export const updateSaleStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    // Paso 1: Validar el body (solo acepta 'completed' o 'cancelled')
    const parsed = updateSaleStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    // Paso 2: Obtener el ID de la venta desde la URL
    const { id } = req.params;

    // Paso 3: Actualizar el estado en la BD
    const sale = await saleService.updateSaleStatus(id, parsed.data);

    // Paso 4: Responder con la venta actualizada
    res.status(200).json(sale);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al actualizar estado de la venta';
    res.status(400).json({ error: message });
  }
};

/**
 * GET /api/sales/employee/:employeeId
 * Retorna todas las ventas de un empleado específico.
 */
export const getSalesByEmployee = async (req: Request, res: Response): Promise<void> => {
  try {
    const sales = await saleService.getSalesByEmployee(req.params.employeeId);
    res.status(200).json(sales);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al obtener ventas del empleado';
    res.status(500).json({ error: message });
  }
};

/**
 * GET /api/sales/buyer/:buyerId
 * Retorna todas las compras de un cliente específico.
 */
export const getSalesByBuyer = async (req: Request, res: Response): Promise<void> => {
  try {
    const sales = await saleService.getSalesByBuyer(req.params.buyerId);
    res.status(200).json(sales);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al obtener compras del usuario';
    res.status(500).json({ error: message });
  }
};

/**
 * TODO 6 (BONUS) IMPLEMENTADO — GET /api/employees/:id/commissions/report
 * Retorna el reporte de comisiones de un empleado agrupado por mes.
 */
export const getCommissionReport = async (req: Request, res: Response): Promise<void> => {
  try {
    // El ID del empleado viene en la URL como :id (definido en employee.routes.ts)
    const report = await saleService.getCommissionReport(req.params.id);
    res.status(200).json(report);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al generar reporte de comisiones';
    res.status(400).json({ error: message });
  }
};