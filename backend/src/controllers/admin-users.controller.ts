import type { Request, Response } from "express";
import { getAuthenticatedUser } from "../middlewares/auth.middleware";
import { adminUsersQuerySchema, uuidParamSchema } from "../schemas/admin.schema";
import * as adminUsersService from "../services/admin-users.service";

export async function listUsers(request: Request, response: Response) {
  const query = adminUsersQuerySchema.parse(request.query);
  const result = await adminUsersService.listUsers(query);
  response.status(200).json(result);
}

export async function getUser(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const user = await adminUsersService.getUserById(id);
  response.status(200).json(user);
}

export async function blockUser(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const admin = getAuthenticatedUser(request);
  const user = await adminUsersService.blockUser(id, admin.id);
  response.status(200).json(user);
}

export async function unblockUser(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const admin = getAuthenticatedUser(request);
  const user = await adminUsersService.unblockUser(id, admin.id);
  response.status(200).json(user);
}
