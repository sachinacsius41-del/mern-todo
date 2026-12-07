const nodemailer = require("nodemailer");

const sendPasswordResetEmail = async (email, resetUrl) => {
    if (
        !process.env.EMAIL_USER ||
        !process.env.EMAIL_APP_PASSWORD
    ) {
        throw new Error("Gmail SMTP configuration is missing");
    }

    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || "smtp.gmail.com",
        port: Number(process.env.EMAIL_PORT) || 465,
        secure: process.env.EMAIL_SECURE !== "false",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_APP_PASSWORD.replace(/\s/g, "")
        }
    });

    await transporter.sendMail({
        from: `"TaskFlow" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Reset your TaskFlow password",

        text: `
Hello,

We received a request to reset your TaskFlow password.

Open the following link to create a new password:

${resetUrl}

This link expires in 15 minutes and can only be used once.

If you did not request this password reset, you can safely ignore this email.
        `,

        html: `
            <div style="
                font-family: Arial, sans-serif;
                max-width: 560px;
                margin: 30px auto;
                padding: 30px;
                border: 1px solid #e5e7eb;
                border-radius: 12px;
                color: #1f2937;
            ">
                <h2 style="color: #4f46e5;">
                    Reset your password
                </h2>

                <p>Hello,</p>

                <p>
                    We received a request to reset your
                    TaskFlow account password.
                </p>

                <p>
                    Click the button below to create a new password.
                </p>

                <a href="${resetUrl}" style="
                    display: inline-block;
                    padding: 13px 22px;
                    background: #4f46e5;
                    color: #ffffff;
                    text-decoration: none;
                    border-radius: 8px;
                    font-weight: bold;
                ">
                    Reset Password
                </a>

                <p style="margin-top: 25px;">
                    This link expires in <strong>15 minutes</strong>
                    and can only be used once.
                </p>

                <p style="color: #6b7280; font-size: 13px;">
                    If you did not request this password reset,
                    you can safely ignore this email.
                </p>
            </div>
        `
    });
};

module.exports = sendPasswordResetEmail;