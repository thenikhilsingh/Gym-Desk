const {
  getUserbyEmail,
  createUser,
  updateUserPassword,
} = require("../db/queries");
const bcrypt = require("bcryptjs");
const { validationResult } = require("../validators/authValidator");
const jwt = require("jsonwebtoken");

const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  if (!process.env.ADMIN_SIGNUP_KEY) {
    return res
      .status(503)
      .json({ message: "Administrator signup is not configured." });
  }
  if (
    typeof req.body.adminSignupKey !== "string" ||
    req.body.adminSignupKey !== process.env.ADMIN_SIGNUP_KEY
  ) {
    return res.status(403).json({ message: "Invalid administrator signup key." });
  }

  try {
    const { firstName, lastName, email, password } = req.body;
    const userExist = await getUserbyEmail(email);
    if (userExist) {
      return res.status(400).json({ message: "Email already exists!" });
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);
    const userCreated = await createUser(
      firstName,
      lastName,
      email,
      hashedPassword,
    );
    const generatedToken = jwt.sign(
      {
        userId: userCreated.id,
        email: userCreated.email,
        isAdmin: userCreated.is_admin,
      },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "30d" },
    );

    return res.status(201).json({
      message: "Registration successful!",
      token: generatedToken,
      userId: userCreated.id.toString(),
      isAdmin: userCreated.is_admin,
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(400).json({ message: "Email already exists!" });
    }
    console.error(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { email, password } = req.body;

    const userExist = await getUserbyEmail(email);
    if (!userExist) {
      return res.status(400).send({ message: "Invalid Credentials!" });
    }

    const isPasswordValid = await bcrypt.compare(password, userExist.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password!",
      });
    }
    if (!userExist.is_admin) {
      return res.status(403).json({ message: "Admin access only." });
    }

    const generatedToken = jwt.sign(
      {
        userId: userExist.id,
        email: userExist.email,
        isAdmin: userExist.is_admin,
      },
      process.env.JWT_SECRET_KEY,
      {
        expiresIn: "30d",
      },
    );

    return res.status(200).json({
      message: "Login Successfull!",
      token: generatedToken,
      userId: userExist.id.toString(),
      isAdmin: userExist.is_admin,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

const user = async (req, res) => {
  try {
    const loggedInUser = req.user;
    return res.status(200).json({ loggedInUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

const changePassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(req.body.newPassword, salt);
    const updatedUser = await updateUserPassword(req.userId, hashedPassword);

    if (!updatedUser) {
      return res.status(404).json({ message: "Administrator account not found." });
    }

    return res.status(200).json({ message: "Password changed successfully." });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to change password." });
  }
};

module.exports = { register, login, user, changePassword };
