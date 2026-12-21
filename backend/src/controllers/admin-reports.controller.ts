import type { Request, Response } from "express";
import { getAuthenticatedUser } from "../middlewares/auth.middleware";
import { adminReportsQuerySchema, uuidParamSchema } from "../schemas/admin.schema";
import * as adminReportsService from "../services/admin-reports.service";

export async function listReports(request: Request, response: Response) {
  const query = adminReportsQuerySchema.parse(request.query);
  const result = await adminReportsService.listReports(query);
  response.status(200).json(result);
}

export async function getReport(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const report = await adminReportsService.getReportById(id);
  response.status(200).json(report);
}

export async function reviewReport(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const admin = getAuthenticatedUser(request);
  const report = await adminReportsService.markReportInReview(id, admin.id);
  response.status(200).json(report);
}

export async function resolveReport(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const admin = getAuthenticatedUser(request);
  const report = await adminReportsService.resolveReport(id, admin.id);
  response.status(200).json(report);
}

export async function rejectReport(request: Request, response: Response) {
  const { id } = uuidParamSchema.parse(request.params);
  const admin = getAuthenticatedUser(request);
  const report = await adminReportsService.rejectReport(id, admin.id);
  response.status(200).json(report);
}
