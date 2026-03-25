import Vehicle from '../models/vehicle.model';
import { CreateVehicleInput, UpdateVehicleInput } from '../schemas/vehicle.schema';

/**
 * Crea un vehículo nuevo. Verifica que placa y VIN no estén duplicados.
 * El schema de Mongoose guarda placa y VIN en MAYÚSCULAS (uppercase: true),
 * pero la búsqueda de duplicados se hace en minúsculas para mayor compatibilidad.
 */
export const createVehicle = async (data: CreateVehicleInput) => {
  const existing = await Vehicle.findOne({
    $or: [{ licensePlate: data.licensePlate.toUpperCase() }, { vin: data.vin.toUpperCase() }],
  });
  if (existing) throw new Error('Ya existe un vehículo con esa placa o VIN');

  return Vehicle.create(data);
};

/**
 * Lista todos los vehículos, con filtro opcional por estado.
 */
export const getAllVehicles = async (status?: string) => {
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  return Vehicle.find(filter).populate('owner', '-password').populate({
    path: 'soldBy',
    populate: { path: 'user', select: '-password' },
  });
};

/**
 * Obtiene un vehículo por su ID de MongoDB (_id).
 * BUG CORREGIDO #5: La función usaba `findOne({ licensePlate: id })` en lugar
 * de `findById(id)`. Esto hacía que buscar por _id (como hacen los tests)
 * nunca encontrara el vehículo, retornando siempre 404.
 */
export const getVehicleById = async (id: string) => {
  const vehicle = await Vehicle.findById(id) // CORRECCIÓN: findById, no findOne({ licensePlate })
    .populate('owner', '-password')
    .populate({ path: 'soldBy', populate: { path: 'user', select: '-password' } });
  if (!vehicle) throw new Error('Vehículo no encontrado');
  return vehicle;
};

/**
 * Actualiza los datos de un vehículo.
 * BUG CORREGIDO #6: Faltaba `{ new: true }`. Sin esta opción, Mongoose retorna
 * el documento anterior a la actualización, haciendo fallar el test de color.
 */
export const updateVehicle = async (id: string, data: UpdateVehicleInput) => {
  const vehicle = await Vehicle.findByIdAndUpdate(id, data, { new: true }); // CORRECCIÓN: { new: true }
  if (!vehicle) throw new Error('Vehículo no encontrado');
  return vehicle;
};

/**
 * Elimina un vehículo. No se puede eliminar si ya fue vendido.
 */
export const deleteVehicle = async (id: string) => {
  const vehicle = await Vehicle.findById(id);
  if (!vehicle) throw new Error('Vehículo no encontrado');
  if (vehicle.status === 'sold') throw new Error('No se puede eliminar un vehículo vendido');
  await Vehicle.findByIdAndDelete(id);
  return { message: 'Vehículo eliminado correctamente' };
};

/**
 * Retorna todos los vehículos disponibles para la venta.
 */
export const getAvailableVehicles = async () => {
  return Vehicle.find({ status: 'available' });
};

/**
 * TODO 7 IMPLEMENTADO — Filtro dinámico de vehículos por múltiples criterios.
 *
 * Recibe parámetros opcionales y construye dinámicamente el objeto de filtro
 * de Mongoose. Solo se agregan al filtro los campos que vengan definidos.
 * Para los rangos de precio se usa $gte (mayor o igual) y $lte (menor o igual).
 *
 * Ruta: GET /api/vehicles/filter?brand=Toyota&minPrice=50000000&status=available
 */
export const filterVehicles = async (filters: {
  brand?: string;
  year?: number;
  fuelType?: string;
  transmission?: string;
  minPrice?: number;
  maxPrice?: number;
  status?: string;
}): Promise<unknown[]> => {
  // Construimos el objeto de filtro solo con los campos presentes
  const filter: Record<string, unknown> = {};

  // Filtros de igualdad directa
  if (filters.brand) filter.brand = filters.brand;
  if (filters.year) filter.year = filters.year;
  if (filters.fuelType) filter.fuelType = filters.fuelType;
  if (filters.transmission) filter.transmission = filters.transmission;
  if (filters.status) filter.status = filters.status;

  // Filtro de rango de precio: usamos $gte y $lte sobre basePrice
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const priceFilter: Record<string, number> = {};
    if (filters.minPrice !== undefined) priceFilter.$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) priceFilter.$lte = filters.maxPrice;
    filter.basePrice = priceFilter;
  }

  return Vehicle.find(filter)
    .populate('owner', '-password')
    .populate({ path: 'soldBy', populate: { path: 'user', select: '-password' } });
};