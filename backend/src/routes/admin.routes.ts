import { Router } from "express";
import { asyncHandler } from "../lib/async-handler";
import { authMiddleware } from "../middlewares/auth.middleware";
import { adminMiddleware } from "../middlewares/admin.middleware";
import * as adminDashboardController from "../controllers/admin-dashboard.controller";
import * as adminUsersController from "../controllers/admin-users.controller";
import * as adminAnimalsController from "../controllers/admin-animals.controller";
import * as adminReportsController from "../controllers/admin-reports.controller";
import * as adminActivitiesController from "../controllers/admin-activities.controller";

const router = Router();

router.use(authMiddleware, asyncHandler(adminMiddleware));

router.get("/dashboard", asyncHandler(adminDashboardController.getDashboard));

router.get("/users", asyncHandler(adminUsersController.listUsers));
router.get("/users/:id", asyncHandler(adminUsersController.getUser));
router.patch("/users/:id/block", asyncHandler(adminUsersController.blockUser));
router.patch("/users/:id/unblock", asyncHandler(adminUsersController.unblockUser));

router.get("/animals", asyncHandler(adminAnimalsController.listAnimals));
router.get("/moderation", asyncHandler(adminAnimalsController.listPendingModeration));
router.get("/animals/:id", asyncHandler(adminAnimalsController.getAnimal));
router.delete("/animals/:id", asyncHandler(adminAnimalsController.deleteAnimal));
router.patch("/animals/:id/approve", asyncHandler(adminAnimalsController.approveAnimal));
router.patch("/animals/:id/reject", asyncHandler(adminAnimalsController.rejectAnimal));

router.get("/reports", asyncHandler(adminReportsController.listReports));
router.get("/reports/:id", asyncHandler(adminReportsController.getReport));
router.patch("/reports/:id/review", asyncHandler(adminReportsController.reviewReport));
router.patch("/reports/:id/resolve", asyncHandler(adminReportsController.resolveReport));
router.patch("/reports/:id/reject", asyncHandler(adminReportsController.rejectReport));

router.get("/activities", asyncHandler(adminActivitiesController.listActivities));

export default router;
