import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import User from "../models/User";
import VerificationCode from "../models/VerificationCode";
import { sendVerificationEmail } from "../services/email.service";
import crypto from "crypto";
import { generateToken } from "../utils/jwt";

const registerSchema = z.object({
  email: z.string().email("Invalid email address"),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters long"),

  phone: z
    .string()
    .regex(/^\+[1-9]\d{7,14}$/, "Invalid phone number format"),
});

export const register = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validationResult = registerSchema.safeParse(req.body);

    if (!validationResult.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validationResult.error.flatten().fieldErrors,
      });

      return;
    }

    const { email, password, phone } = validationResult.data;

    const normalizedEmail = email.toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      res.status(409).json({
        message: "Email is already registered",
      });

      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      email: normalizedEmail,
      phone,
      passwordHash,
      isVerified: false,
      balance: 0,
    });
    const verificationCode = crypto
                                .randomInt(100000, 1000000)
                                .toString();

    const codeHash = await bcrypt.hash(verificationCode, 10);

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await VerificationCode.deleteMany({
                                        userId: user._id,
                                        });

        await VerificationCode.create({
        userId: user._id,
        codeHash,
        expiresAt,
        });

    await sendVerificationEmail(user.email, verificationCode);

   res.status(201).json({
        message: "Registration started. Verification code sent.",
        user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        isVerified: user.isVerified,
        },
    });
  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};

const verifySchema = z.object({
  email: z.string().email("Invalid email address"),

  code: z
    .string()
    .regex(/^\d{6}$/, "Verification code must contain exactly 6 digits"),
});

export const verifyEmail = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validationResult = verifySchema.safeParse(req.body);

    if (!validationResult.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validationResult.error.flatten().fieldErrors,
      });

      return;
    }

    const { email, code } = validationResult.data;

    const normalizedEmail = email.toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      res.status(404).json({
        message: "User not found",
      });

      return;
    }

    if (user.isVerified) {
      res.status(400).json({
        message: "Account is already verified",
      });

      return;
    }

    const verification = await VerificationCode.findOne({
      userId: user._id,
    }).sort({
      createdAt: -1,
    });

    if (!verification) {
      res.status(400).json({
        message: "Verification code is invalid or expired",
      });

      return;
    }

    if (verification.expiresAt.getTime() < Date.now()) {
      await VerificationCode.deleteMany({
        userId: user._id,
      });

      res.status(400).json({
        message: "Verification code has expired",
      });

      return;
    }

    const isCodeValid = await bcrypt.compare(
      code,
      verification.codeHash
    );

    if (!isCodeValid) {
      res.status(400).json({
        message: "Invalid verification code",
      });

      return;
    }

    const initialBalance = crypto.randomInt(1000, 10001);

    user.isVerified = true;
    user.balance = initialBalance;

    await user.save();

    await VerificationCode.deleteMany({
      userId: user._id,
    });

    const token = generateToken(user._id.toString());

    res.status(200).json({
      message: "Account verified successfully",
      
      token,

      user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        isVerified: user.isVerified,
        balance: user.balance,
      },
    });
  } catch (error) {
    console.error("Verification error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const validationResult = loginSchema.safeParse(req.body);

    if (!validationResult.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validationResult.error.flatten().fieldErrors,
      });
      return;
    }

    const { email, password } = validationResult.data;

    const normalizedEmail = email.toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!isPasswordValid) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    if (!user.isVerified) {
      res.status(403).json({
        message: "Please verify your account before logging in",
      });
      return;
    }

    const token = generateToken(
      user._id.toString()
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        email: user.email,
        phone: user.phone,
        balance: user.balance,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  }
};