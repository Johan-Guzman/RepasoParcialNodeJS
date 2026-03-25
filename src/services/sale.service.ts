import mongoose from 'mongoose';
import Sale, { SaleDocument } from '../models/sale.model';
import Vehicle from '../models/vehicle.model';
import Employee from '../models/employee.model';
import User from '../models/user.model';
import { CreateSaleInput, UpdateSaleStatusInput } from '../schemas/sale.schema';

/**
 * TODO 1 IMPLEMENTADO — Crea una nueva venta.
 *
 * Flujo completo:
 * 1. Valida que el vehículo exista y esté disponible.
 * 2. Valida que el comprador exista y esté activo.
 * 3. Valida que el empleado vendedor exista y esté activo.
 * 4. Calcula la comisión congelando el commissionRate del empleado EN ESE MOMENTO.
 * 5. Determina el estado inicial según el método de pago:
 *    - cash → completed + vehículo sold
 *    - otros → pending + vehículo reserved
 * 6. Guarda la venta y actualiza el vehículo.
 * 7. Retorna la venta con populate de relaciones.
 *
 * El sellerId viene del JWT (middleware isEmployee), no del body del cliente.
 */
export const createSale = async (sellerId: string, data: CreateSaleInput): Promise<SaleDocument> => {
  // Paso 1: Validar vehículo
  const vehicle = await Vehicle.findById(data.vehicleId);
  if (!vehicle) throw new Error('Vehículo no encontrado');
  if (vehicle.status !== 'available') throw new Error('El vehículo no está disponible');

  // Paso 2: Validar comprador
  const buyer = await User.findById(data.buyerId);
  if (!buyer || buyer.isActive === false) throw new Error('Comprador no encontrado o inactivo');

  // Paso 3: Validar empleado vendedor (viene del JWT, no del body)
  const seller = await Employee.findById(sellerId);
  if (!seller || seller.isActive === false) throw new Error('Empleado no encontrado o inactivo');

  // Paso 4: Calcular comisión — se congela el commissionRate del empleado en este momento.
  // Esto asegura que si la comisión cambia en el futuro, el historial no se ve afectado.
  const commissionRate = seller.commissionRate;
  const commissionAmount = data.salePrice * commissionRate / 100;

  // Paso 5: Determinar estados según método de pago
  const isCash = data.paymentMethod === 'cash';
  const saleStatus = isCash ? 'completed' : 'pending';
  const vehicleStatus = isCash ? 'sold' : 'reserved';

  // Paso 6: Crear el documento de venta
  const sale = await Sale.create({
    vehicle: data.vehicleId,
    buyer: data.buyerId,
    seller: sellerId,
    salePrice: data.salePrice,
    commissionRate,        // % congelado del empleado en este momento
    commissionAmount,      // salePrice × commissionRate / 100
    paymentMethod: data.paymentMethod,
    status: saleStatus,
    saleDate: data.saleDate ? new Date(data.saleDate) : new Date(),
    notes: data.notes,
  });

  // Paso 7: Actualizar el vehículo
  vehicle.status = vehicleStatus;
  if (isCash) {
    // Si el pago es en efectivo, la venta está completa: asignamos propietario y vendedor
    vehicle.owner = buyer._id;
    vehicle.soldBy = seller._id;
    vehicle.soldAt = new Date();
  }
  await vehicle.save();

  // Paso 8: Retornar la venta con datos relacionados
  return sale.populate([
    { path: 'vehicle' },
    { path: 'buyer', select: '-password' },
    { path: 'seller', populate: { path: 'user', select: '-password' } },
  ]);
};

/**
 * Lista todas las ventas del sistema (para el admin).
 * Ordenadas de más reciente a más antigua.
 */
export const getAllSales = async () => {
  return Sale.find()
    .populate('vehicle')
    .populate('buyer', '-password')
    .populate({ path: 'seller', populate: { path: 'user', select: '-password' } })
    .sort({ saleDate: -1 });
};

/**
 * Obtiene una venta específica por su ID.
 * Lanza error si no existe.
 */
export const getSaleById = async (id: string) => {
  const sale = await Sale.findById(id)
    .populate('vehicle')
    .populate('buyer', '-password')
    .populate({ path: 'seller', populate: { path: 'user', select: '-password' } });
  if (!sale) throw new Error('Venta no encontrada');
  return sale;
};

/**
 * TODO 2 IMPLEMENTADO — Actualiza el estado de una venta (solo admin).
 *
 * Transiciones permitidas:
 * - pending → completed: vehículo pasa a 'sold', se asigna owner y soldBy.
 * - pending → cancelled: vehículo vuelve a 'available', se limpian owner y soldBy.
 *
 * Esta función recibe el _id de la venta y el nuevo estado deseado.
 */
export const updateSaleStatus = async (id: string, data: UpdateSaleStatusInput): Promise<unknown> => {
  // Buscar la venta con todos sus datos relacionados
  const sale = await Sale.findById(id)
    .populate('vehicle')
    .populate('buyer', '-password')
    .populate('seller');
  if (!sale) throw new Error('Venta no encontrada');

  // Obtener el vehículo para actualizarlo
  const vehicle = await Vehicle.findById((sale.vehicle as any)._id ?? sale.vehicle);
  if (!vehicle) throw new Error('Vehículo asociado no encontrado');

  // Aplicar el cambio de estado y actualizar el vehículo en consecuencia
  if (data.status === 'completed') {
    // La venta se confirma: el vehículo queda vendido
    vehicle.status = 'sold';
    vehicle.owner = (sale.buyer as any)._id ?? sale.buyer;
    vehicle.soldBy = (sale.seller as any)._id ?? sale.seller;
    vehicle.soldAt = new Date();
  } else if (data.status === 'cancelled') {
    // La venta se cancela: el vehículo se libera de nuevo
    vehicle.status = 'available';
    vehicle.owner = undefined;
    vehicle.soldBy = undefined;
    vehicle.soldAt = null;
  }
  // Si status === 'pending', no se hacen cambios en el vehículo

  // Guardar ambos documentos
  sale.status = data.status;
  if (data.notes) sale.notes = data.notes;
  await vehicle.save();
  await sale.save();

  return sale;
};

/**
 * Retorna todas las ventas de un empleado específico.
 */
export const getSalesByEmployee = async (employeeId: string) => {
  return Sale.find({ seller: employeeId })
    .populate('vehicle')
    .populate('buyer', '-password')
    .sort({ saleDate: -1 });
};

/**
 * Retorna todas las compras de un cliente específico.
 */
export const getSalesByBuyer = async (buyerId: string) => {
  return Sale.find({ buyer: buyerId })
    .populate('vehicle')
    .populate({ path: 'seller', populate: { path: 'user', select: '-password' } })
    .sort({ saleDate: -1 });
};

/**
 * TODO 3 (BONUS) IMPLEMENTADO — Reporte de comisiones agrupado por mes.
 *
 * Usa MongoDB Aggregation Pipeline para agrupar las ventas no canceladas
 * de un empleado por año y mes, calculando totales de ventas y comisiones.
 *
 * Pipeline:
 * 1. $match: filtra por empleado y excluye canceladas.
 * 2. $group: agrupa por año/mes, sumando ventas y comisiones.
 * 3. $sort: ordena cronológicamente ascendente.
 * 4. $project: da forma al output final limpio (sin _id).
 */
export const getCommissionReport = async (employeeId: string): Promise<unknown[]> => {
  const report = await Sale.aggregate([
    {
      // Paso 1: Solo ventas del empleado que no estén canceladas
      $match: {
        seller: new mongoose.Types.ObjectId(employeeId),
        status: { $ne: 'cancelled' },
      },
    },
    {
      // Paso 2: Agrupar por año y mes de saleDate
      $group: {
        _id: {
          year: { $year: '$saleDate' },
          month: { $month: '$saleDate' },
        },
        totalSales: { $sum: 1 },                       // contar ventas
        totalCommission: { $sum: '$commissionAmount' }, // sumar comisiones
      },
    },
    {
      // Paso 3: Ordenar de más antiguo a más reciente
      $sort: { '_id.year': 1, '_id.month': 1 },
    },
    {
      // Paso 4: Dar formato limpio al resultado
      $project: {
        _id: 0,
        year: '$_id.year',
        month: '$_id.month',
        totalSales: 1,
        totalCommission: 1,
      },
    },
  ]);

  return report;
};