import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";

config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../../.env") });

const requiredOAuthSettings = [
    "GOOGLE_USER",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GOOGLE_REFRESH_TOKEN",
];
const missingOAuthSettings = requiredOAuthSettings.filter(
    (setting) => !process.env[setting]?.trim()
);

let transporter;
if (missingOAuthSettings.length) {
    console.error(`Email transporter is not configured. Missing: ${missingOAuthSettings.join(", ")}`);
} else {
    transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            type: "OAuth2",
            user: process.env.GOOGLE_USER,
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
        },
    });

    transporter.verify()
        .then(() => console.log("Email transporter is ready to send emails"))
        .catch((error) => {
            console.error(
                "Email transporter verification failed. Check that the OAuth refresh token is current and belongs to GOOGLE_USER:",
                error.code || error.message
            );
        });
}

export async function sendEmail({ to, subject, html, text }) {
    if (!transporter) {
        throw new Error(
            `Email transporter is not configured. Missing: ${missingOAuthSettings.join(", ")}`
        );
    }

    const mailOptions = {
        from: process.env.GOOGLE_USER,
        to,
        subject,
        html,
        text
    };

    const details = await transporter.sendMail(mailOptions);
    console.log("Email sent:", details);
}