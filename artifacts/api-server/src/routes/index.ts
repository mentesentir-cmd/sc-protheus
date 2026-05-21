import { Router, type IRouter } from "express";
import healthRouter from "./health";
import keywordRulesRouter from "./keywordRules";

const router: IRouter = Router();

router.use(healthRouter);
router.use(keywordRulesRouter);

export default router;
