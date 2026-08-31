import nodemailer from "nodemailer";

const getTransporter = () => {
  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT);
  const secure = process.env.EMAIL_SECURE === "true";
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!host || !port || !user || !pass) {
    throw new Error("Email configuration is incomplete");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
  });
};

export const sendVerificationEmail = async (
  email: string,
  code: string
): Promise<void> => {
  const transporter = getTransporter();

  const from = process.env.EMAIL_FROM;

  if (!from) {
    throw new Error("EMAIL_FROM is not defined");
  }

  await transporter.sendMail({
    from,
    to: email,
    subject: "Banking App Verification Code",
    text: `Your verification code is ${code}. It expires in 10 minutes.`,
    html: `
      <h2>Verify your account</h2>
      <p>Your verification code is:</p>
      <h1>${code}</h1>
      <p>This code expires in 10 minutes.</p>
    `,
  });
};