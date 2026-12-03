# AI Tools Directory

Independent informational directory published at https://ai.quinnfavo.com/ via GitHub Pages.

## Security and editorial policy

The page uses static HTML, local CSS and a local SVG. No JavaScript, external images, forms, advertisements, tracking, or automatic redirects are required. The meta CSP restricts resource loading; it cannot enforce response-header-only directives such as frame-ancestors or HSTS.

Only reviewed official provider landing pages may be linked. Display their hostnames and use direct HTTPS links without tracking parameters. Confirm the destination and any redirects, reputation, ownership, and current terms before adding or restoring entries. Do not promise free access or publish unverified usage figures. Older listings remain available in Git history for editorial review; do not restore them wholesale.

## Validation

Run `node _tests/validate.mjs` before publishing. The checks guard the static resource and reviewed-link contract; they are not a malware scanner or a substitute for live browser and DNS checks.

## Incident recovery checklist

- Verify GitHub Pages custom-domain ownership, DNS records and Enforce HTTPS in repository/account settings; avoid dangling and wildcard records.
- Verify that the deployed commit matches the reviewed source. Inspect HTTP and HTTPS responses, redirects, unexpected routes and browser network traffic on desktop and mobile.
- Review account access, recent changes and DNS/hosting audit logs. Rotate credentials if compromise is suspected or confirmed.
- Inspect all samples in Google Search Console Security Issues. Request review only after production content is verified and all affected URLs have been addressed.
- Do not treat robots.txt, canonical URLs or a successful Pages build as evidence that Safe Browsing has cleared the warning.
