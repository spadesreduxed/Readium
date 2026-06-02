import { Router, type IRouter } from "express";
import { sessionMiddleware } from "../middlewares/session";
import healthRouter from "./health";
import meRouter from "./me";
import usersRouter from "./users";
import messagesRouter from "./messages";
import conversationsRouter from "./conversations";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(sessionMiddleware);

router.use(healthRouter);
router.use(meRouter);
router.use(usersRouter);
router.use(messagesRouter);
router.use(conversationsRouter);
router.use(statsRouter);

export default router;
