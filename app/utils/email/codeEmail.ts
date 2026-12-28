import { SITE_URL as SITE } from "../linkPreview";

/**
 * The email that carries a sign-up or log-in code. It's in both languages because Neon
 * doesn't say which one the person uses. Email apps only understand old-style HTML, hence
 * the tables and inline styles.
 */
export function codeEmail(code: string) {
  // Gmail blocks web fonts, so it gets the next one in the list. Apple Mail shows Geist.
  const font = "font-family:Geist,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>Bingeclub</title>
<!--[if !mso]><!--><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;600&display=swap"><!--<![endif]-->
</head>
<body style="margin:0;padding:0;background:#0a0a0a">
<div style="display:none;max-height:0;overflow:hidden">Escríbelo en Bingeclub para entrar. Enter it on Bingeclub to get in.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0a0a0a" style="background:#0a0a0a">
<tr><td align="center" style="padding:40px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:420px;${font}">
<tr><td style="padding-bottom:28px"><a href="${SITE}"><img src="${SITE}/apple-icon.png" width="72" height="72" alt="Bingeclub" style="display:block;border:0;margin-left:-20px;color:#ededed"></a></td></tr>
<tr><td style="font-size:28px;line-height:34px;font-weight:600;letter-spacing:-0.5px;color:#ededed">Este es tu código</td></tr>
<tr><td style="padding-top:8px;font-size:15px;line-height:22px;color:#a3a3a3">Escríbelo en Bingeclub para confirmar tu correo y entrar.</td></tr>
<tr><td style="padding:28px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td align="center" bgcolor="#171717" style="background:#171717;border:1px solid #333333;border-radius:16px;padding:22px 8px 22px 18px;font-size:38px;line-height:44px;font-weight:600;letter-spacing:10px;color:#ffffff">${code}</td>
</tr></table>
</td></tr>
<tr><td style="font-size:14px;line-height:21px;color:#a3a3a3">Si no lo pediste, ignora este correo. No compartas el código con nadie.</td></tr>
<tr><td style="padding-top:24px"><div style="border-top:1px solid #262626;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td lang="en" style="padding-top:16px;font-size:14px;line-height:21px;color:#a3a3a3"><strong style="color:#ededed;font-weight:600">In English:</strong> enter this code on Bingeclub to confirm your email and get in. If you didn't ask for it, ignore this email. Don't share the code with anyone.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = `${code} es tu código de Bingeclub. Escríbelo en la web para confirmar tu correo y entrar.
Si no lo pediste, ignora este correo. No compartas el código con nadie.

${code} is your Bingeclub code. Enter it on the site to confirm your email and get in.
If you didn't ask for it, ignore this email. Don't share the code with anyone.`;

  return { subject: `${code} es tu código de Bingeclub`, html, text };
}
