const { Router } = require("express");
const {
  register,
  login,
  user,
  changePassword,
} = require("../controllers/authController");
const authMiddleware = require("../middlewares/authMiddleware");
const {
  registerValidator,
  loginValidator,
  changePasswordValidator,
} = require("../validators/authValidator");

const authRouter = Router();

authRouter.post("/register", registerValidator, register);
authRouter.post("/login", loginValidator, login);
authRouter.patch(
  "/password",
  authMiddleware,
  changePasswordValidator,
  changePassword,
);
authRouter.get("/user", authMiddleware, user);

module.exports = { authRouter };
