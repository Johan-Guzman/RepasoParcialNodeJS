import { Request, Response } from 'express';
import * as vehicleService from '../services/vehicle.service';
import { createVehicleSchema, updateVehicleSchema } from '../schemas/vehicle.schema';

/**
 * POST /api/vehicles
 * Crea un nuevo vehículo. Solo admin.
 */
export const createVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = createVehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const vehicle = await vehicleService.createVehicle(parsed.data);
    res.status(201).json(vehicle);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al crear vehículo';
    res.status(400).json({ error: message });
  }
};

/**
 * GET /api/vehicles
 * Lista todos los vehículos. Acceso: Employee/Admin.
 * Acepta query param ?status=available para filtrar por estado.
 */
export const getAllVehicles = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.query as { status?: string };
    const vehicles = await vehicleService.getAllVehicles(status);
    res.status(200).json(vehicles);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al obtener vehículos';
    res.status(500).json({ error: message });
  }
};

/**
 * GET /api/vehicles/available
 * Lista solo los vehículos con status 'available'. Cualquier usuario autenticado.
 */
export const getAvailableVehicles = async (_req: Request, res: Response): Promise<void> => {
  try {
    const vehicles = await vehicleService.getAvailableVehicles();
    res.status(200).json(vehicles);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al obtener vehículos disponibles';
    res.status(500).json({ error: message });
  }
};

/**
 * GET /api/vehicles/:id
 * Obtiene un vehículo por su _id de MongoDB. Acceso: Employee/Admin.
 */
export const getVehicleById = async (req: Request, res: Response): Promise<void> => {
  try {
    const vehicle = await vehicleService.getVehicleById(req.params.id);
    res.status(200).json(vehicle);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Vehículo no encontrado';
    res.status(404).json({ error: message });
  }
};

/**
 * PUT /api/vehicles/:id
 * Actualiza los datos de un vehículo. Acceso: Employee/Admin.
 */
export const updateVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = updateVehicleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const vehicle = await vehicleService.updateVehicle(req.params.id, parsed.data);
    res.status(200).json(vehicle);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al actualizar vehículo';
    res.status(400).json({ error: message });
  }
};

/**
 * DELETE /api/vehicles/:id
 * Elimina un vehículo (si no está vendido). Solo admin.
 */
export const deleteVehicle = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await vehicleService.deleteVehicle(req.params.id);
    res.status(200).json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al eliminar vehículo';
    res.status(400).json({ error: message });
  }
};

/**
 * TODO 7 IMPLEMENTADO — GET /api/vehicles/filter
 * Filtra vehículos por múltiples criterios opcionales recibidos como query params.
 *
 * Query params soportados:
 *   brand, year, fuelType, transmission, status → igualdad directa
 *   minPrice, maxPrice → rango sobre basePrice ($gte / $lte)
 *
 * Ejemplo: GET /api/vehicles/filter?brand=Toyota&minPrice=50000000&status=available
 *
 * Los valores numéricos (year, minPrice, maxPrice) se parsean con Number()
 * porque los query params llegan como strings desde la URL.
 */
export const filterVehicles = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      brand,
      year,
      fuelType,
      transmission,
      minPrice,
      maxPrice,
      status,
    } = req.query as Record<string, string | undefined>;

    // Construir el objeto de filtros, parseando números donde corresponde
    const filters = {
      brand,
      year: year ? Number(year) : undefined,
      fuelType,
      transmission,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      status,
    };

    const vehicles = await vehicleService.filterVehicles(filters);
    res.status(200).json(vehicles);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error al filtrar vehículos';
    res.status(500).json({ error: message });
  }
};