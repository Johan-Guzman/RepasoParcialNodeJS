import Sale, { SaleDocument } from '../models/sale.model';
import Vehicle, { VehicleDocument } from '../models/vehicle.model';
import Employee from '../models/employee.model';
import User from '../models/user.model';
import { CreateSaleInput, UpdateSaleStatusInput } from '../schemas/sale.schema';

// ============================================================
// TODO 1 — Implementar createSale
// ============================================================
// Esta función registra una nueva venta. Deben:
//
// 1. Buscar el vehículo por `data.vehicleId` y validar que:
//    - Exista en la BD
//    - Su `status` sea 'available' (si no, lanzar error)
//
// 2. Buscar el comprador por `data.buyerId` y validar que:
//    - Exista y esté activo (`isActive: true`)
//
// 3. Buscar el empleado vendedor por `sellerId` y validar que:
//    - Exista y esté activo
//    - IMPORTANTE: la comisión (`commissionRate`) vive en el
//      modelo Employee, NO se recibe desde el cliente. Deben
//      leerla del empleado y congelarla en la venta para que
//      cambios futuros no alteren el historial.
//
// 4. Calcular la comisión:
//    commissionAmount = salePrice * commissionRate / 100
//
// 5. Determinar el estado inicial según el método de pago:
//    - 'cash'     → saleStatus = 'completed', vehicleStatus = 'sold'
//    - cualquier otro → saleStatus = 'pending', vehicleStatus = 'reserved'
//
// 6. Crear el documento Sale en la BD con todos los campos.
//
// 7. Actualizar el vehículo: cambiar status, asignar owner,
//    soldBy y soldAt (solo si es cash).
//
// 8. Retornar la venta con populate de vehicle, buyer y seller.
// ============================================================
export const createSale = async (_sellerId: string, _data: CreateSaleInput): Promise<SaleDocument> => {
  const findCarsh = Vehicle.findById(_data.vehicleId);
  let disponible = Vehicle.find({status: true});
  const buyer = Vehicle.findById(_data.buyerId);
  const seller = User.find({isActive:false})
  const medioPagoCash = Sale.find({paymentMethod:"cash"})


  if(!findCarsh){
    throw new ReferenceError("Vehículo no encontrado");
  }
  if(!disponible){
throw new ReferenceError("El vehículo no está disponible");
  }
  if(!buyer){
    throw new ReferenceError("Comprador no encontrado o inactivo");
  }
  if(!seller){
     throw new ReferenceError("Empleado no encontrado o inactivo");
  }

  try{
  
  if(!medioPagoCash){
    
    
     Vehicle.findOneAndUpdate(
        { _data },
        { status: "sold", owner:_data.buyerId, soldBy:_sellerId},
        { new: true }
     )

  }
}
catch(error){

} 
const comisiones =   _data.salePrice * 0  / 100

return await Sale.create({_data, commissionAmount: comisiones, status: "completed"});

};

export const getAllSales = async () => {
  return Sale.find()
    .populate('vehicle')
    .populate('buyer', '-password')
    .populate({ path: 'seller', populate: { path: 'user', select: '-password' } })
    .sort({ saleDate: -1 });
};

export const getSaleById = async (id: string) => {
  const sale = await Sale.findById(id)
    .populate('vehicle')
    .populate('buyer', '-password')
    .populate({ path: 'seller', populate: { path: 'user', select: '-password' } });
  if (!sale) throw new Error('Venta no encontrada');
  return sale;
};

// ============================================================
// TODO 2 — Implementar updateSaleStatus
// ============================================================
// Esta función actualiza el estado de una venta existente.
// Solo el admin puede llamarla (el middleware lo controla).
//
// 1. Buscar la venta por `id` y actualizarla con `data.status`.
//    Si no existe, lanzar error.
//
// 2. Según el nuevo estado, actualizar el vehículo vinculado:
//    - 'completed' → vehículo.status = 'sold', asignar soldAt
//    - 'cancelled' → vehículo.status = 'available',
//                    limpiar owner, soldBy y soldAt (null)
//    - 'pending'   → sin cambios en el vehículo
//
// 3. Retornar la venta actualizada.
// ============================================================
export const updateSaleStatus = async (_id: string, _data: UpdateSaleStatusInput): Promise<unknown> => {
  
  const findVenta = await getSaleById(_id);
  if(!findVenta){
    throw new Error('Venta no encontrada');
  }
  if(!Sale.findOne({status:"complete"})){
    throw new Error('Venta no encontrada');
  }else{
    Sale.updateOne({status:"soldAt"})
  }
        
   














  throw new Error('updateSaleStatus no implementado aún');
};

export const getSalesByEmployee = async (employeeId: string) => {
  return Sale.find({ seller: employeeId })
    .populate('vehicle')
    .populate('buyer', '-password')
    .sort({ saleDate: -1 });
};

export const getSalesByBuyer = async (buyerId: string) => {
  return Sale.find({ buyer: buyerId })
    .populate('vehicle')
    .populate({ path: 'seller', populate: { path: 'user', select: '-password' } })
    .sort({ saleDate: -1 });
};

// ============================================================
// TODO 3 (BONUS) — Implementar getCommissionReport
// ============================================================
// Generar un reporte de comisiones de un empleado agrupado
// por mes. Solo deben contar ventas con status 'completed'.
//
// El resultado esperado es un array como:
// [
//   { month: '2026-01', totalCommission: 950000, salesCount: 3 },
//   { month: '2026-02', totalCommission: 1200000, salesCount: 4 },
// ]
//
// Pista: pueden usar MongoDB aggregation pipeline con $group
// y $dateToString para formatear el mes.
// ============================================================
export const getCommissionReport = async (_employeeId: string): Promise<unknown[]> => {
  // TODO: implementar con aggregation pipeline
  throw new Error('getCommissionReport no implementado aún');
};
