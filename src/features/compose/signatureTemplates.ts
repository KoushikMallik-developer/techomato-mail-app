export type SignatureStyle = 'email' | 'techomato' | 'plain'

export interface SignatureFields {
  name: string
  title: string
  company: string
  location: string
}

export const SIGNATURE_STYLES: { id: SignatureStyle; label: string }[] = [
  { id: 'email', label: 'Techomato Email logo' },
  { id: 'techomato', label: 'Techomato logo' },
  { id: 'plain', label: 'No logo' },
]

const FONT = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const esc = (s: string) => s.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Signature HTML for any user: tables and inline styles only, because Gmail and Outlook strip the rest.
 *  `origin` is where the logos live (the app's own /email/ folder), so images load for recipients. */
export function buildSignature(style: SignatureStyle, f: SignatureFields, origin: string): string {
  const line = (text: string, css: string) => (text.trim() ? `<div style="${css}">${esc(text)}</div>` : '')
  const details =
    line(f.name, 'font-size:16px;font-weight:700;color:#1c2229') +
    line(f.title, 'font-size:14px;color:#4b5561') +
    line(f.company, 'font-size:14px;font-weight:600;color:#c93d24') +
    line(f.location, 'font-size:13px;color:#69737e')
  const img = (file: string, alt: string) =>
    `<img src="${origin}/email/${file}" width="56" height="56" alt="${alt}" style="display:block;border:0;width:56px;height:56px;margin:0 auto">`
  const logo =
    style === 'email'
      ? `${img('email-logo.png', 'Techomato Email')}<div style="margin-top:4px;font-size:14px;font-weight:700;line-height:1.2;color:#1c2229">Techomato Email</div>`
      : style === 'techomato'
        ? img('techomato-logo.png', 'Techomato')
        : ''
  const logoCell = logo ? `<td style="padding:0 16px 0 0;vertical-align:middle;text-align:center">${logo}</td>` : ''
  const rule = logo ? 'border-left:2px solid #c93d24;padding:2px 0 2px 16px;' : ''
  return (
    `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;${FONT}"><tr>` +
    `${logoCell}<td style="${rule}vertical-align:middle;line-height:1.45;${FONT}">${details}</td></tr></table>`
  )
}
