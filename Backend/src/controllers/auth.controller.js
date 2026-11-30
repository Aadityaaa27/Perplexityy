import userModel from "../models/user.model.js";
import jwt from "jsonwebtoken";
import { sendEmail } from "../services/mail.service.js";

async function sendVerificationEmail(user, subject) {
    const emailVerificationToken = jwt.sign(
        { email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: "24h" }
    );
    const backendUrl = process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000";

    await sendEmail({
        to: user.email,
        subject,
        html: `
            <p>Hi ${user.username},</p>
            <p>Please verify your email address by clicking the link below:</p>
            <a href="${backendUrl}/api/auth/verify-email?token=${emailVerificationToken}">Verify Email</a>
        `,
    });
}

/**
 * @desc Register a new user
 * @route POST /api/auth/register
 * @access Public
 * @body { username, email, password }
 */
export async function register(req, res) {

    const { username, email, password } = req.body;

    const existingUser = await userModel.findOne({
        $or: [ { email }, { username } ]
    })

    if (existingUser) {
        const message = existingUser.email === email
            ? "This email is already registered. Log in and resend the verification email if needed."
            : "This username is already taken.";
        return res.status(400).json({
            message,
            success: false,
            err: "User already exists"
        })
    }

    const user = await userModel.create({ username, email, password })

    let verificationEmailSent = true;
    try {
        await sendVerificationEmail(user, "Welcome to Perplexity!");
    } catch (error) {
        console.error("Registration email failed:", error);
        verificationEmailSent = false;
    }

    return res.status(201).json({
        message: verificationEmailSent
            ? "Account created. Check your email to verify your account."
            : "Account created, but the verification email could not be sent. Use the resend option on the login page.",
        success: true,
        verificationEmailSent,
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    });



}

/**
 * @desc Login user and return JWT token
 * @route POST /api/auth/login
 * @access Public
 * @body { email, password }
 */
export async function login(req, res) {
    const { email, password } = req.body;

    const user = await userModel.findOne({ email })

    if (!user) {
        return res.status(400).json({
            message: "Invalid email or password",
            success: false,
            err: "User not found"
        })
    }

    const isPasswordMatch = await user.comparePassword(password);

    if (!isPasswordMatch) {
        return res.status(400).json({
            message: "Invalid email or password",
            success: false,
            err: "Incorrect password"
        })
    }

    if (!user.verified) {
        return res.status(400).json({
            message: "Please verify your email before logging in",
            success: false,
            err: "Email not verified"
        })
    }

    const token = jwt.sign({
        id: user._id,
        username: user.username,
    }, process.env.JWT_SECRET, { expiresIn: '30d' })

    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
    });

    res.status(200).json({
        message: "Login successful",
        success: true,
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })

}

export async function resendVerification(req, res) {
    const user = await userModel.findOne({ email: req.body.email });

    if (!user || user.verified) {
        return res.status(200).json({
            message: "If an unverified account exists for this email, a verification link has been sent.",
            success: true,
        });
    }

    try {
        await sendVerificationEmail(user, "Verify your Perplexity account");
    } catch (error) {
        console.error("Verification email resend failed:", error);
        return res.status(503).json({
            message: "Could not send the verification email. Check the email service configuration and try again.",
            success: false,
        });
    }

    return res.status(200).json({
        message: "If an unverified account exists for this email, a verification link has been sent.",
        success: true,
    });
}


/**
 * @desc Get current logged in user's details
 * @route GET /api/auth/get-me
 * @access Private
 */
export async function getMe(req, res) {
    if (!req.user) {
        return res.status(200).json({
            message: "No active session",
            success: true,
            user: null,
        });
    }

    const userId = req.user.id;

    const user = await userModel.findById(userId).select("-password");

    if (!user) {
        return res.status(404).json({
            message: "User not found",
            success: false,
            err: "User not found"
        })
    }

    res.status(200).json({
        message: "User details fetched successfully",
        success: true,
        user
    })
}


/**
 * @desc Verify user's email address
 * @route GET /api/auth/verify-email
 * @access Public
 * @query { token }
 */
export async function verifyEmail(req, res) {
    const { token } = req.query;

    try {


        const decoded = jwt.verify(token, process.env.JWT_SECRET);


        const user = await userModel.findOne({ email: decoded.email });

        if (!user) {
            return res.status(400).json({
                message: "Invalid token",
                success: false,
                err: "User not found"
            })
        }

        user.verified = true;

        await user.save();

        const html =
            `
        <h1>Email Verified Successfully!</h1>
        <p>Your email has been verified. You can now log in to your account.</p>
        <a href="${process.env.FRONTEND_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:5173"}/login">Go to Login</a>
    `

        return res.send(html);
    } catch (err) {
        return res.status(400).json({
            message: "Invalid or expired token",
            success: false,
            err: err.message
        })
    }
}