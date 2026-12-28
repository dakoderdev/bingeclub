import nodemailer from "nodemailer";
import { codeEmail } from "@/utils/email/codeEmail";
import { field } from "@/utils/email/field";
import { isFromNeon } from "@/utils/email/neonWebhook";

/**
 * Neon Auth calls this instead of sending its own email whenever someone needs a code.
 * Any 5xx makes Neon try again, up to three times. The person is never told about a
 * failure, so every one is logged.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  try {
    if (!(await isFromNeon(rawBody, request.headers))) {
      console.error("auth email: refused a request that Neon didn't sign");
      return new Response(null, { status: 401 });
    }

    const event: unknown = JSON.parse(rawBody);
    if (field(event, "event_type") !== "send.otp") return new Response(null, { status: 204 });

    const to = field(field(event, "user"), "email");
    const code = field(field(event, "event_data"), "otp_code");
    if (typeof to !== "string" || typeof code !== "string" || !/^\d+$/.test(code)) {
      console.error("auth email: no address or code in event", field(event, "event_id"));
      return new Response(null, { status: 400 });
    }

    const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = process.env;
    if (!user || !pass) throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be set");

    // Neon gives up after 10 seconds, so stop before that.
    const gmail = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass }, connectionTimeout: 4000, greetingTimeout: 4000, socketTimeout: 6000 });
    await gmail.sendMail({ from: { name: "Bingeclub", address: user }, to, ...codeEmail(code) });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("auth email:", error);
    return new Response(null, { status: 500 });
  }
}
