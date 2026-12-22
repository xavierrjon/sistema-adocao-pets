import { Router } from "express";
import { asyncHandler } from "../lib/async-handler";
import { authMiddleware } from "../middlewares/auth.middleware";
import { createReportRateLimiter } from "../middlewares/rate-limit.middleware";
import * as reportController from "../controllers/report.controller";

const router = Router();

router.post("/", authMiddleware, createReportRateLimiter, asyncHandler(reportController.createReport));

export default router;
