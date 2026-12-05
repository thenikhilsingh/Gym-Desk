const { Router } = require("express");
const { login, user } = require("../controllers/authController");
const authMiddleware = require("../middlewares/authMiddleware");
const { loginValidator } = require("../validators/authValidator");

const authRouter = Router();

authRouter.post("/login", loginValidator, login);
authRouter.get("/user", authMiddleware, user);

module.exports = { authRouter };
