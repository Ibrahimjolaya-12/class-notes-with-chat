
import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { User } from "../Models/Auth.model.js";

import {
  forgotPassword,
  resetPassword,
} from "../Controller/user.controller.js";

const router = express.Router();


// ================= REGISTER =================

router.post("/register", async (req, res) => {

  try {

    const {
      name,
      email,
      password,
      agNumber,
    } = req.body || {};


    // Validate fields

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password ||
      typeof agNumber !== "string" ||
      !agNumber.trim()
    ) {

      return res.status(400).json({
        success: false,
        message: "All fields including AG Number are required",
      });

    }


    // Normalize values

    const normalizedName = name.trim();

    const normalizedEmail = email.trim().toLowerCase();

    const normalizedAgNumber = agNumber.trim().toUpperCase();


    // Check existing email

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {

      return res.status(400).json({
        success: false,
        message: "User already exists with this email",
      });

    }


    // Check existing AG Number

    const existingAg = await User.findOne({
      agNumber: normalizedAgNumber,
    });

    if (existingAg) {

      return res.status(400).json({
        success: false,
        message: "User already exists with this AG Number",
      });

    }


    // Hash password

    const hashedPassword = await bcrypt.hash(
      password,
      10
    );


    // Create user

    const newUser = new User({

      name: normalizedName,

      email: normalizedEmail,

      password: hashedPassword,

      agNumber: normalizedAgNumber,

    });


    await newUser.save();


    return res.status(201).json({

      success: true,

      message: "User registered successfully",

    });


  } catch (error) {

    console.error("REGISTER ERROR:", error);

    return res.status(500).json({

      success: false,

      message: "Internal Server Error",

    });

  }

});


// ================= LOGIN =================

router.post("/login", async (req, res) => {

  try {

    // Safely read request body

    const body = req.body || {};


    // Debugging (Never log password)

    console.log("========== LOGIN DEBUG ==========");

    console.log("BODY TYPE:", typeof body);

    console.log("BODY KEYS:", Object.keys(body));

    console.log("IDENTIFIER RECEIVED:", Boolean(body.identifier));

    console.log("EMAIL RECEIVED:", Boolean(body.email));

    console.log("AG NUMBER RECEIVED:", Boolean(body.agNumber));

    console.log("PASSWORD RECEIVED:", Boolean(body.password));

    console.log("CONTENT TYPE:", req.headers["content-type"]);

    console.log("=================================");


    // Support multiple field names

    const rawIdentifier =
      body.identifier ??
      body.email ??
      body.agNumber ??
      "";


    const password = body.password;


    // Validate request

    if (
      typeof rawIdentifier !== "string" ||
      !rawIdentifier.trim() ||
      typeof password !== "string" ||
      !password
    ) {

      return res.status(400).json({

        success: false,

        message: "Email/AG Number and password are required",

      });

    }


    const loginField = rawIdentifier.trim();


    // Determine email or AG Number

    const isEmail = loginField.includes("@");


    const user = await User.findOne(

      isEmail

        ? {
            email: loginField.toLowerCase(),
          }

        : {
            agNumber: loginField.toUpperCase(),
          }

    );


    // User not found

    if (!user) {

      return res.status(400).json({

        success: false,

        message: "Invalid Credentials",

      });

    }


    // Compare password

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );


    if (!isMatch) {

      return res.status(400).json({

        success: false,

        message: "Invalid Credentials",

      });

    }


    // Check JWT secret

    if (!process.env.SECRET_TOKEN) {

      console.error("SECRET_TOKEN is missing");

      return res.status(500).json({

        success: false,

        message: "Authentication configuration error",

      });

    }


    // Generate JWT token

    const token = jwt.sign(

      {
        email: user.email,
        id: user._id,
      },

      process.env.SECRET_TOKEN,

      {
        expiresIn: "1d",
      }

    );


    // Successful response

    return res.status(200).json({

      success: true,

      message: "Login successful",

      token,

      user: {

        _id: user._id,

        name: user.name,

        email: user.email,

        agNumber: user.agNumber || null,

        semester: user.semester || "Semester 1",

      },

    });


  } catch (error) {

    console.error("LOGIN ERROR:", error);

    return res.status(500).json({

      success: false,

      message: "Internal Server Error",

    });

  }

});


// ================= FORGOT PASSWORD =================

router.post(
  "/forgot-password",
  forgotPassword
);


// ================= RESET PASSWORD =================

router.post(
  "/reset-password/:token",
  resetPassword
);


export default router;
