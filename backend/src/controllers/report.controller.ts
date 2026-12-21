import type { Request, Response } from "express";
import { getAuthenticatedUser } from "../middlewares/auth.middleware";
import { createReportSchema } from "../schemas/report.schema";
import * as reportService from "../services/report.service";

export async function createReport(request: Request, response: Response) {
  const data = createReportSchema.parse(request.body);
  const reporter = getAuthenticatedUser(request);
  const report = await reportService.createReport(reporter.id, data);
  response.status(201).json(report);
}
