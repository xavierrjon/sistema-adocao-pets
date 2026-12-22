import type { Request, Response } from "express";
import * as adminDashboardService from "../services/admin-dashboard.service";

export async function getDashboard(_request: Request, response: Response) {
  const dashboard = await adminDashboardService.getDashboard();
  response.status(200).json(dashboard);
}
