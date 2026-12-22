import type { Request, Response } from "express";
import { adminActivitiesQuerySchema } from "../schemas/admin.schema";
import * as adminActivitiesService from "../services/admin-activities.service";

export async function listActivities(request: Request, response: Response) {
  const query = adminActivitiesQuerySchema.parse(request.query);
  const result = await adminActivitiesService.listActivities(query);
  response.status(200).json(result);
}
