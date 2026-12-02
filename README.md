# Advera Creative website

Official public website: https://advera-website.onrender.com/ (Render static site service `advera-website`, auto-deploys on every commit to `main`)

Source: a simple static HTML/CSS site with no build dependencies. The homepage (`index.html`) uses `assets/advera.css` and `assets/advera.js` (vanilla JS; optional Lenis smooth scroll from unpkg) for its interactive ad lab, TikTok-style phone feed, scroll-driven concept gallery and motion effects. Everything degrades gracefully with `prefers-reduced-motion`. Public design examples are explicitly speculative; don't claim past client results.


## Digital Excel templates

Advera Creative also sells three one-time, manually editable Excel downloads for freelancers, creators, and small service businesses. They are **templates, not SaaS apps**:

- [Freelancer Profit & Pricing Studio — A$19](https://znhn0w-z4.myshopify.com/products/freelancer-profit-pricing-studio-excel-template)
- [Creator Content Production OS — A$24](https://znhn0w-z4.myshopify.com/products/creator-content-production-os-excel-template)
- [Client Onboarding & Delivery Hub — A$29](https://znhn0w-z4.myshopify.com/products/client-onboarding-delivery-hub-excel-template)

[Browse all Excel templates](https://znhn0w-z4.myshopify.com/collections/digital-tools-templates) or [view free actual workbook previews](https://znhn0w-z4.myshopify.com/pages/free-workbook-previews).

## Publishing

Render service: https://dashboard.render.com/static/srv-dbomr65g1s2s73fn0cp0
Workspace: Advera's workspace
Git branch: `main`
Build command: `echo 'Static site ready'`
Publish directory: `.`

GitHub is connected inside Render (Git credentials: the creativeadvera-arch account) and Auto-Deploy is set to **On Commit**, so merges to `main` go live automatically. If a change doesn't appear, open the service in Render and use **Manual Deploy → Deploy latest commit**.

To enable GitHub auto-deploy: in Render Account Settings, add GitHub to Git Deployment Credentials, grant the Render GitHub application repository access to `creativeadvera-arch/advera-website`, and ensure the service's Git Credentials/Auto-Deploy setting uses that connection. Verify success with an actual test commit and a corresponding new Render deployment; don't presume a setting alone proves it works.

## Site files

- `index.html`: approved main landing page, pricing, services, FAQs and email CTA
- `privacy.html`: public enquiry data-handling notice
- `favicon.svg`: site browser icon
- `robots.txt`, `sitemap.xml`: crawler guidance
- `render.yaml`: static site Blueprint for reference

No direct payment processor, website analytics, client portal or lead form has been configured. Leads contact `creativeadvera@gmail.com` via email links. Don't add scripts or additional data collection without updating the privacy notice.
