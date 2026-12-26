/** Inline #04 Vault Keyhole Disc logo SVG (zero external requests, pure vector). */
export function logoSvg(size: number, fill: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <g fill="${fill}">
      <path d="M13 2H51A11 11 0 0 1 62 13V51A11 11 0 0 1 51 62H35V48.748A18 18 0 1 0 29 48.748V62H13A11 11 0 0 1 2 51V13A11 11 0 0 1 13 2Z"/>
      <circle cx="32" cy="31" r="6"/>
    </g>
  </svg>`;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
