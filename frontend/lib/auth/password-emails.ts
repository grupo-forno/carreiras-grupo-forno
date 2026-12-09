// Invite and reset emails, sent from Next.js

import nodemailer, { type Transporter } from "nodemailer";

// Must match `resetPasswordTokenExpiresIn` in options.ts.
export const PASSWORD_LINK_EXPIRES_IN_SECONDS = 60 * 60 * 24;
const EXPIRY_TEXT = "24 horas";

export type PasswordLinkKind = "invite" | "reset";

// The same rules as SMTP_PORT in the backend's config/env.ts: a whole number from 1 to 65535, 587 when unset
function smtpPort(): number | null {
  const raw = process.env.SMTP_PORT?.trim();
  if (!raw) return 587;
  const port = Number(raw);
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : null;
}

// Servers on this machine, such as Mailpit, which offer no encryption
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

/** Whether to refuse sending unless the server upgrades the connection with STARTTLS. */
export function mustStartTls(
  host: string | undefined,
  secure: boolean,
  // SMTP_REQUIRE_TLS=false allows an unencrypted server by name, such as Mailpit at "mailpit" in
  // Docker Compose; true always requires it. Unset, only this machine is exempt.
  requireTls: string | undefined = process.env.SMTP_REQUIRE_TLS,
): boolean {
  if (secure) return false;
  if (requireTls === "false") return false;
  if (requireTls === "true") return true;
  return !LOCAL_HOSTS.has((host ?? "").toLowerCase());
}

/** Whether invite and reset emails can actually be sent. */
export function isAuthMailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM && smtpPort() !== null);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Same layout as the backend emails, inline styles only

function emailButton(href: string, label: string): string {
  return [
    '<div style="text-align:center;margin:28px 0 8px">',
    `<a href="${escapeHtml(href)}" style="display:inline-block;background:#e06e2b;color:#ffffff;padding:13px 30px;border-radius:9999px;font-size:14px;font-weight:600;text-decoration:none">${label}</a>`,
    "</div>",
  ].join("");
}

/** The site's own address, where the email logos live. Read at run time (not NEXT_PUBLIC_*). */
function siteUrl(): string {
  return (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function emailCard(opts: {
  heading: string;
  subtitle?: string;
  bodyHtml: string;
}): string {
  const img = (file: string, alt: string, w: number, h: number, block = false) =>
    `<img src="${siteUrl()}/assets/email/${file}" alt="${alt}" width="${w}" height="${h}" style="${block ? "display:block;" : "display:inline-block;vertical-align:middle;"}border:0;outline:none;width:${w}px;height:${h}px">`;
  return [
    "<div style=\"background:#f5f2ee;padding:40px 16px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif\">",
    '<div style="max-width:560px;margin:0 auto">',
    `<div style="padding:0 4px 20px">${img("grupo-forno.png", "Grupo Forno", 196, 32, true)}</div>`,
    '<div style="background:#e06e2b;height:4px;line-height:4px;font-size:0;border-radius:12px 12px 0 0">&nbsp;</div>',
    '<div style="background:#ffffff;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 12px 12px;padding:32px 36px 28px">',
    `<h1 style="margin:0 0 ${opts.subtitle ? "6px" : "20px"};font-size:22px;font-weight:700;color:#111827;line-height:1.3">${opts.heading}</h1>`,
    opts.subtitle
      ? `<p style="margin:0 0 20px;font-size:14px;color:#6b7280">${opts.subtitle}</p>`
      : "",
    opts.bodyHtml,
    "</div>",
    '<div style="padding:28px 4px 0;text-align:center">',
    '<div style="font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#9ca3af;margin:0 0 12px">Empresas do Grupo Forno</div>',
    img("forno-paulista.png", "Forno Paulista", 55, 56),
    '<span style="display:inline-block;width:28px"></span>',
    img("forno-trattoria.png", "Forno Trattoria", 95, 56),
    '<p style="font-size:12px;color:#9ca3af;margin:16px 0 0">Carreiras Grupo Forno</p>',
    "</div>",
    "</div>",
    "</div>",
  ].join("");
}

function paragraph(html: string): string {
  return `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155">${html}</p>`;
}

function fallbackLink(url: string): string {
  const safe = escapeHtml(url);
  return [
    '<p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#94a3b8">',
    "Se o botão não funcionar, copie este link no navegador:<br>",
    `<a href="${safe}" style="color:#64748b;word-break:break-all">${safe}</a>`,
    "</p>",
  ].join("");
}

export function buildPasswordEmail(
  kind: PasswordLinkKind,
  opts: { name?: string | null; url: string },
): { subject: string; html: string } {
  const greeting = paragraph(
    opts.name?.trim() ? `Olá, ${escapeHtml(opts.name.trim())}!` : "Olá!",
  );

  if (kind === "invite") {
    return {
      subject: "Crie sua senha de acesso ao sistema de recrutamento",
      html: emailCard({
        heading: "Crie sua senha",
        subtitle: "Você foi convidado para o sistema de recrutamento",
        bodyHtml: [
          greeting,
          paragraph(
            "Uma conta foi criada para você no sistema de recrutamento. Escolha uma senha para concluir o cadastro.",
          ),
          emailButton(opts.url, "Criar senha"),
          paragraph(
            `Este link vale por ${EXPIRY_TEXT} e só pode ser usado uma vez. Se expirar, use "Esqueceu a senha?" na página de login para receber outro.`,
          ),
          fallbackLink(opts.url),
        ].join(""),
      }),
    };
  }

  return {
    subject: "Redefina sua senha do sistema de recrutamento",
    html: emailCard({
      heading: "Redefina sua senha",
      bodyHtml: [
        greeting,
        paragraph(
          "Recebemos um pedido para redefinir a senha da sua conta no sistema de recrutamento.",
        ),
        emailButton(opts.url, "Redefinir senha"),
        paragraph(
          `Este link vale por ${EXPIRY_TEXT} e só pode ser usado uma vez. Se você não fez esse pedido, ignore este e-mail; sua senha continua a mesma.`,
        ),
        fallbackLink(opts.url),
      ].join(""),
    }),
  };
}

let transport: Transporter | null = null;

// Same SMTP settings as the backend's mail.service.ts
function getTransport(): Transporter {
  if (!transport) {
    const user = process.env.SMTP_USER;
    const secure = process.env.SMTP_SECURE === "true";
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: smtpPort() ?? 587,
      secure,
      // Without this, a server that does not offer STARTTLS would get the password and the email unencrypted
      requireTLS: mustStartTls(process.env.SMTP_HOST, secure),
      ...(user ? { auth: { user, pass: process.env.SMTP_PASSWORD ?? "" } } : {}),
      // Greet the server as our mail domain, not the container's random hostname: Google's relay
      // answers "421 Try again later (EHLO)" to a name it does not like
      ...(process.env.MAIL_FROM?.includes("@") ? { name: process.env.MAIL_FROM.split("@")[1] } : {}),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }
  return transport;
}

async function sendThroughSmtp(message: { to: string; subject: string; html: string }): Promise<void> {
  await getTransport().sendMail({
    from: { name: process.env.MAIL_FROM_NAME || "Carreiras Grupo Forno", address: process.env.MAIL_FROM ?? "" },
    to: message.to,
    subject: message.subject,
    html: message.html,
  });
}

/** Send the email. Never throws so we don't reveal if the account exists */
export async function sendPasswordLinkEmail(opts: {
  kind: PasswordLinkKind;
  to: string;
  name?: string | null;
  url: string;
}): Promise<void> {
  if (!isAuthMailConfigured()) {
    if (process.env.NODE_ENV === "development") {
      console.log(
        `[password-emails] Email is not configured. ${opts.kind === "invite" ? "Set password" : "Reset password"} link for ${opts.to}:\n${opts.url}`,
      );
    } else {
      // Never log the link outside dev
      console.warn(
        `[password-emails] Email is not configured; no ${opts.kind} email was sent. Set SMTP_HOST, MAIL_FROM and a valid SMTP_PORT.`,
      );
    }
    return;
  }

  try {
    const { subject, html } = buildPasswordEmail(opts.kind, opts);
    await sendThroughSmtp({ to: opts.to, subject, html });
  } catch (error) {
    console.error(`[password-emails] Failed to send ${opts.kind} email:`, error);
  }
}
