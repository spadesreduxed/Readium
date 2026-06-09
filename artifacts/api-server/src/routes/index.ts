import { Router, type IRouter } from "express";
import { sessionMiddleware } from "../middlewares/session";
import healthRouter from "./health";
import authRouter from "./auth";
import meRouter from "./me";
import usersRouter from "./users";
import messagesRouter from "./messages";
import conversationsRouter from "./conversations";
import statsRouter from "./stats";
import adminRouter from "./admin";
import imagesRouter from "./images";

const router: IRouter = Router();

router.use(sessionMiddleware);

router.use(healthRouter);
router.use(authRouter);
router.use(meRouter);
router.use(usersRouter);
router.use(messagesRouter);
router.use(conversationsRouter);
router.use(statsRouter);
router.use(adminRouter);
router.use(imagesRouter);

export default router;
