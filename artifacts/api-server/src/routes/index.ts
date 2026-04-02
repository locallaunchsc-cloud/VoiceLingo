import { Router, type IRouter } from "express";
import healthRouter from "./health";
import transcribeRouter from "./transcribe";
import translateRouter from "./translate";
import speakRouter from "./speak";
import voiceDesignRouter from "./voice-design";

const router: IRouter = Router();

router.use(healthRouter);
router.use(transcribeRouter);
router.use(translateRouter);
router.use(speakRouter);
router.use(voiceDesignRouter);

export default router;
