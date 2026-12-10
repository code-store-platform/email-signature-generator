'use strict';

// The signature markup uses attributes that are obsolete on web pages (cellpadding, border, bgcolor)
// because Outlook and other email clients still rely on them.
// noinspection HtmlDeprecatedAttribute

/*
 * Builds the email signature. Nothing here touches the page; app.js handles the form and preview.
 *
 * The HTML below is written for email clients, not browsers: layout is done with tables,
 * styles are inline, and image sizes are set as attributes because Outlook ignores CSS sizes.
 */
const SignatureGenerator = (() => {
    const ACCENT_COLOR = '#FF01B0';
    const ICON_COLOR = '#000000';
    const FONT_STYLE = 'font-family: Arial, sans-serif;';
    const LOGO_URL = 'https://d36urhup7zbd7q.cloudfront.net/6225923908960256/5259067245068288/4aa19989-1c25-4d29-b788-c748f22340f4/logo.gif?ck=1747823660.47#logo';
    const WEBSITE = { url: 'https://code.store', text: 'code.store' };

    const SOCIAL_ICON_SIZE = 20;
    const CONTACT_ICON_SIZE = 14;
    const CONTACT_ICON_IDS = { phone: '9659', website: '53372' };

    // The key is also the id of the matching form field.
    const SOCIAL_NETWORKS = [
        { key: 'linkedin', label: 'LinkedIn', iconId: 'Xd9dyghg48d5' },
        { key: 'facebook', label: 'Facebook', iconId: 'UtuOAMO6cCHq' },
        { key: 'instagram', label: 'Instagram', iconId: 'xmBM0gQ596LO' },
        { key: 'youtube', label: 'YouTube', iconId: 'YBWof31cWNxO' },
        { key: 'twitter', label: 'X', iconId: 'L5LOu2UuSZnG' },
    ];

    const FIELD_IDS = ['name', 'position', 'phone', 'bookMeeting', ...SOCIAL_NETWORKS.map((network) => network.key)];

    const MIN_PHONE_DIGITS = 5;

    const MESSAGES = {
        nameRequired: 'Full Name is required.',
        positionRequired: 'Position is required.',
        invalidPhone: 'This phone number does not look valid.',
        invalidLink: 'This does not look like a valid link.',
    };

    function escapeHtml(value) {
        return value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Returns '' for an empty value, a normalized http(s) URL, or null if the value is not a valid link.
    function normalizeUrl(value) {
        if (!value) return '';
        const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
        try {
            const url = new URL(withScheme);
            if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
            if (!url.hostname.includes('.')) return null;
            return url.href;
        } catch (err) {
            return null;
        }
    }

    // Keeps only what a tel: link accepts, e.g. "+33 (781) 040-121" -> "+33781040121".
    function phoneToDialString(phone) {
        return phone.replace(/[^\d+]/g, '');
    }

    /*
     * Checks trimmed form values (an object with a string for every id in FIELD_IDS).
     * Returns `errors` (field id -> message) and `data`, the cleaned input for buildSignature.
     * Invalid optional fields are left out of `data`, so a preview can still be built.
     */
    function validate(values) {
        const errors = {};

        if (!values.name) errors.name = MESSAGES.nameRequired;
        if (!values.position) errors.position = MESSAGES.positionRequired;

        const phoneDigits = phoneToDialString(values.phone);
        if (values.phone && phoneDigits.replace(/\D/g, '').length < MIN_PHONE_DIGITS) {
            errors.phone = MESSAGES.invalidPhone;
        }

        const readUrl = (id) => {
            const url = normalizeUrl(values[id]);
            if (url === null) errors[id] = MESSAGES.invalidLink;
            return url || '';
        };

        const socialLinks = SOCIAL_NETWORKS
            .map((network) => ({ network, url: readUrl(network.key) }))
            .filter(({ url }) => url);
        const bookMeetingUrl = readUrl('bookMeeting');

        return {
            errors,
            data: {
                name: values.name,
                position: values.position,
                phone: errors.phone ? '' : values.phone,
                phoneDigits,
                socialLinks,
                bookMeetingUrl,
            },
        };
    }

    // Icons are requested at 2x the displayed size to stay sharp on retina screens.
    function iconUrl(id, displaySize, color) {
        return `https://img.icons8.com/?size=${displaySize * 2}&id=${id}&format=png&color=${color.replace('#', '')}`;
    }

    function iconImage(src, alt, size) {
        const sizeStyle = `width: ${size}px; height: ${size}px;`;
        return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${size}" height="${size}" border="0" style="display: block; ${sizeStyle} border: 0;" />`;
    }

    function socialIconCell(network, url) {
        const image = iconImage(iconUrl(network.iconId, SOCIAL_ICON_SIZE, ICON_COLOR), network.label, SOCIAL_ICON_SIZE);
        return `
              <td style="padding-right: 5px;">
                <a href="${escapeHtml(url)}" target="_blank">${image}</a>
              </td>`;
    }

    function contactRow(iconId, alt, href, text) {
        const image = iconImage(iconUrl(iconId, CONTACT_ICON_SIZE, ACCENT_COLOR), alt, CONTACT_ICON_SIZE);
        return `
              <tr>
                <td style="padding: 2px 6px 2px 0; vertical-align: middle;">${image}</td>
                <td style="${FONT_STYLE} font-size: 14px; vertical-align: middle;"><a href="${escapeHtml(href)}" style="text-decoration: none; color: #000000;">${escapeHtml(text)}</a></td>
              </tr>`;
    }

    function contactRows(phone, phoneDigits) {
        const phoneRow = phone ? contactRow(CONTACT_ICON_IDS.phone, 'Phone', `tel:${phoneDigits}`, phone) : '';
        return phoneRow + contactRow(CONTACT_ICON_IDS.website, 'Website', WEBSITE.url, WEBSITE.text);
    }

    function socialRow(socialLinks) {
        if (!socialLinks.length) return '';
        const cells = socialLinks.map(({ network, url }) => socialIconCell(network, url)).join('');
        return `
      <tr>
        <td style="padding-top: 8px;">
          <table cellpadding="0" cellspacing="0" border="0">
            <tr>${cells}
            </tr>
          </table>
        </td>
      </tr>`;
    }

    // The button is a coloured table cell: Outlook ignores padding and background on a bare link.
    function bookMeetingRow(bookMeetingUrl) {
        if (!bookMeetingUrl) return '';
        return `
      <tr>
        <td style="padding-top: 8px;">
          <table cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td bgcolor="${ACCENT_COLOR}" style="background-color: ${ACCENT_COLOR}; border-radius: 4px; padding: 6px 12px;">
                <a href="${escapeHtml(bookMeetingUrl)}" target="_blank" style="${FONT_STYLE} font-size: 14px; color: #ffffff; text-decoration: none; display: inline-block;">Book a Meeting</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
    }

    // Takes the `data` returned by validate() and returns the signature HTML.
    function buildSignature({ name, position, phone, phoneDigits, socialLinks, bookMeetingUrl }) {
        return `
<table cellpadding="0" cellspacing="0" border="0" style="${FONT_STYLE} font-size: 14px; color: #000000;">
  <tr>
    <td style="vertical-align: middle; padding-right: 10px;">
      <img src="${LOGO_URL}" alt="code.store" width="130" height="130" border="0" style="display: block; width: 130px; height: 130px; border: 0;" />
    </td>
    <td style="vertical-align: middle; border-left: 1px solid #000000; padding-left: 10px;">
      <table cellpadding="0" cellspacing="0" border="0" style="${FONT_STYLE} font-size: 14px; color: #000000;">
        <tr>
          <td style="${FONT_STYLE} font-size: 16px; font-weight: bold; color: #000000;">${escapeHtml(name)}</td>
        </tr>
        <tr>
          <td style="${FONT_STYLE} font-size: 14px; font-weight: bold; color: #000000;">${escapeHtml(position)}</td>
        </tr>
        <tr>
          <td style="padding-top: 8px;">
            <table cellpadding="0" cellspacing="0" border="0">${contactRows(phone, phoneDigits)}
            </table>
          </td>
        </tr>${socialRow(socialLinks)}${bookMeetingRow(bookMeetingUrl)}
      </table>
    </td>
  </tr>
  <tr>
    <td colspan="2" style="${FONT_STYLE} padding-top: 10px; font-style: italic; font-size: 12px; color: #333333;">
      "We get <b style="color: ${ACCENT_COLOR};">it done</b>." - code.store
    </td>
  </tr>
</table>`;
    }

    // Plain-text version of a rendered signature (its text content): one signature line per text line.
    function toPlainText(renderedText) {
        return renderedText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .join('\n');
    }

    return {
        FIELD_IDS,
        validate,
        buildSignature,
        toPlainText,
    };
})();
