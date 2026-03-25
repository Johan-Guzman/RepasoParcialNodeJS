import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.model';
import { RegisterUserInput, LoginInput } from '../schemas/user.schema';

const JWT_SECRET = process.env.JWT_SECRET as string;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Registra un nuevo usuario en el sistema.
 *
 * BUG CORREGIDO #7: La función retornaba `user.toObject()` directamente,
 * lo que incluía el campo `password` (hasheado) en la respuesta.
 * El test `expect(res.body.user.password).toBeUndefined()` fallaba porque
 * la contraseña sí venía en la respuesta.
 *
 * CORRECCIÓN: Se desestructura el objeto para excluir `password` antes de retornar.
 */
export const register = async (data: RegisterUserInput) => {
  const existingUser = await User.findOne({
    $or: [{ email: data.email }, { documentId: data.documentId }],
  });

  if (existingUser) {
    throw new Error('Ya existe un usuario con ese email o documento');
  }

  const hashedPassword = await bcrypt.hash(data.password, 10);
  const user = await User.create({ ...data, password: hashedPassword });

  // CORRECCIÓN: Excluir la contraseña antes de retornar.
  // El controller envuelve esto en { message, user: resultado },
  // así que retornamos el objeto plano del usuario sin contraseña.
  const { password: _pw, ...userWithoutPassword } = user.toObject();
  return userWithoutPassword;
};

/**
 * Autentica un usuario y retorna un JWT.
 * Solo usuarios activos (isActive: true) pueden iniciar sesión.
 */
export const login = async (data: LoginInput) => {
  const user = await User.findOne({ email: data.email, isActive: true });

  if (!user) {
    throw new Error('Credenciales inválidas');
  }

  const isPasswordValid = await bcrypt.compare(data.password, user.password);
  if (!isPasswordValid) {
    throw new Error('Credenciales inválidas');
  }

  const token = jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
  );

  const { password: _pw, ...userWithoutPassword } = user.toObject();
  return { user: userWithoutPassword, token };
};