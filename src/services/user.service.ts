import User from '../models/user.model';
import { UpdateUserInput } from '../schemas/user.schema';



/**
 * Obtiene todos los usuarios activos (no eliminados).
 * BUG CORREGIDO #1: El filtro por `role` no se aplicaba. Aunque el parámetro `role`
 * llegaba a la función, nunca se agregaba al objeto `filter`, por lo que
 * GET /api/users?role=client devolvía TODOS los usuarios sin importar el rol.
 */
export const getAllUsers = async (role?: string) => {
  const filter: Record<string, unknown> = { deletedAt: null };

  // Si se pasa un rol como query param, se filtra por él
  if (role) filter.role = role;

  return User.find(filter).select('-password');
};

/**
 * Obtiene un usuario por su ID.
 * La contraseña se excluye con `.select('-password')`.
 */
export const getUserById = async (id: string) => {
  const user = await User.findById(id).select('-password');
  if (!user) throw new Error('Usuario no encontrado');
  return user;
};

/**
 * Actualiza los datos de un usuario.
 * Usa `{ new: true }` para retornar el documento actualizado.
 */
export const updateUser = async (id: string, data: UpdateUserInput) => {
  const user = await User.findByIdAndUpdate(id, data, { new: true }).select('-password');
  if (!user) throw new Error('Usuario no encontrado');
  return user;
};

/**
 * Desactiva un usuario (soft delete).
 * BUG CORREGIDO #2: `isActive` estaba siendo puesto en `true` al "eliminar",
 * cuando debería ponerse en `false`. El soft delete debe desactivar al usuario,
 * no activarlo.
 */
export const deleteUser = async (id: string) => {
  const user = await User.findByIdAndUpdate(
    id,
    { isActive: false, deletedAt: new Date() }, // CORRECCIÓN: false, no true
    { new: true }
  ).select('-password');
  if (!user) throw new Error('Usuario no encontrado');
  return user;
};