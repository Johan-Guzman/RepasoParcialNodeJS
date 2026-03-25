import Employee from '../models/employee.model';
import User from '../models/user.model';
import { CreateEmployeeInput, UpdateEmployeeInput } from '../schemas/employee.schema';

/**
 * Crea un perfil de empleado vinculado a un usuario existente.
 * Si el usuario tenía rol 'client', lo actualiza a 'employee'.
 */
export const createEmployee = async (data: CreateEmployeeInput) => {
  const user = await User.findById(data.userId);
  if (!user) throw new Error('Usuario no encontrado');

  // Si el usuario era cliente, lo promovemos a empleado
  if (user.role === 'client') {
    await User.findByIdAndUpdate(data.userId, { role: 'employee' });
  }

  // Un usuario no puede tener más de un perfil de empleado
  const existing = await Employee.findOne({ user: data.userId });
  if (existing) throw new Error('Este usuario ya tiene un perfil de empleado');

  return Employee.create({
    user: data.userId,
    position: data.position,
    department: data.department,
    hireDate: data.hireDate ? new Date(data.hireDate) : new Date(),
    commissionRate: data.commissionRate,
    salary: data.salary,
    notes: data.notes,
  });
};

/**
 * Lista todos los empleados activos con datos del usuario (sin contraseña).
 */
export const getAllEmployees = async () => {
  return Employee.find({ isActive: true }).populate('user', '-password');
};

/**
 * Obtiene un empleado por su ID.
 * BUG CORREGIDO #3: El populate de 'user' no excluía la contraseña.
 * Se exponía `user.password` en la respuesta, lo cual es un riesgo de seguridad.
 */
export const getEmployeeById = async (id: string) => {
  const employee = await Employee.findById(id).populate('user', '-password'); // CORRECCIÓN: excluir password
  if (!employee) throw new Error('Empleado no encontrado');
  return employee;
};

/**
 * Actualiza los datos de un empleado.
 * BUG CORREGIDO #4: Faltaba `{ new: true }` en findByIdAndUpdate.
 * Sin esta opción, Mongoose retorna el documento ANTES de la actualización,
 * por lo que el test de `expect(res.body.commissionRate).toBe(10)` fallaba
 * porque recibía el valor anterior.
 */
export const updateEmployee = async (id: string, data: UpdateEmployeeInput) => {
  const employee = await Employee.findByIdAndUpdate(id, data, { new: true }).populate( // CORRECCIÓN: { new: true }
    'user',
    '-password'
  );
  if (!employee) throw new Error('Empleado no encontrado');
  return employee;
};

/**
 * Retorna las ventas completadas de un empleado y el total de comisiones acumuladas.
 * Solo cuenta ventas con status 'completed' para el resumen.
 */
export const getEmployeeCommissions = async (employeeId: string) => {
  const Sale = (await import('../models/sale.model')).default;
  const sales = await Sale.find({ seller: employeeId, status: 'completed' }).populate('vehicle');
  const totalCommission = sales.reduce((acc, s) => acc + s.commissionAmount, 0);
  return { sales, totalCommission, salesCount: sales.length };
};