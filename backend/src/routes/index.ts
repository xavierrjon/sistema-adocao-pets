import { Router } from "express";
import healthRoute from "./health";
import authRoutes from "./auth.routes";
import animalRoutes from "./animal.routes";
import userRoutes from "./user.routes";
import adminRoutes from "./admin.routes";
import reportRoutes from "./report.routes";

const router = Router();

router.use(healthRoute);
router.use("/auth", authRoutes);
router.use("/animals", animalRoutes);
router.use("/users", userRoutes);
router.use("/admin", adminRoutes);
router.use("/reports", reportRoutes);

export default router;
