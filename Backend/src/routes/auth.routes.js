import { Router } from "express";
import { register, verifyEmail, login, getMe, resendVerification } from "../controllers/auth.controller.js";
import { registerValidator, loginValidator, resendVerificationValidator } from "../validators/auth.validator.js";
import { authUser, optionalAuthUser } from "../middleware/auth.middleware.js";

const authRouter = Router();

authRouter.post("/register", registerValidator, register);

authRouter.post("/login", loginValidator, login)

authRouter.post("/resend-verification", resendVerificationValidator, resendVerification);




authRouter.get('/get-me', optionalAuthUser, getMe)

authRouter.get('/verify-email', verifyEmail)

export default authRouter;