import { Router } from "express";
import { register, login, logout, getMe } from "../controllers/auth.controller.js";
import { registerValidator, loginValidator } from "../validators/auth.validator.js";
import { optionalAuthUser } from "../middleware/auth.middleware.js";

const authRouter = Router();

authRouter.post("/register", registerValidator, register);

authRouter.post("/login", loginValidator, login)

authRouter.post("/logout", logout);
authRouter.get('/get-me', optionalAuthUser, getMe)

export default authRouter;