import type { Request, Response } from "express";
import { getAuthenticatedUser } from "../middlewares/auth.middleware";
import {
  adminAnimalsQuerySchema,
  adminModerationQuerySchema,
  rejectAnimalSchema,
  uuidParamSchema,
} from "../schemas/admin.schema";
import * as adminAnimalsService from "../services/admin-animals.service";

export async function listAnimals(request: Request, response: Response) {
  const query = adminAnimalsQuerySchema.parse(request.query);
  const result = await adminAnimalsService.listAnimals(query);
  response.status(200).json(result);
}

export async function getAnimal(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const animal = await adminAnimalsService.getAnimalById(id);
  response.status(200).json(animal);
}

export async function deleteAnimal(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const admin = getAuthenticatedUser(request);
  await adminAnimalsService.deleteAnimalAsAdmin(id, admin.id);
  response.status(204).send();
}

export async function listPendingModeration(request: Request, response: Response) {
  const query = adminModerationQuerySchema.parse(request.query);
  const result = await adminAnimalsService.listPendingModeration(query);
  response.status(200).json(result);
}

export async function approveAnimal(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const admin = getAuthenticatedUser(request);
  const animal = await adminAnimalsService.approveAnimal(id, admin.id);
  response.status(200).json(animal);
}

export async function rejectAnimal(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const { reason } = rejectAnimalSchema.parse(request.body);
  const admin = getAuthenticatedUser(request);
  const animal = await adminAnimalsService.rejectAnimal(id, admin.id, reason);
  response.status(200).json(animal);
}
