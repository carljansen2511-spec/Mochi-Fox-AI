import { Router, type IRouter } from "express";
import healthRouter from "./health";
import mochiFoxChatRouter from "./mochi-fox-chat";

const router: IRouter = Router();

router.use(healthRouter);
router.use(mochiFoxChatRouter);

export default router;
