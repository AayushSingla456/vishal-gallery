# Verification and release status

The public site is [Vishal Gallery](https://vishal-gallery.netlify.app) on the verified Netlify Free team. The [production deployment](https://app.netlify.com/projects/vishal-gallery/deploys/6b3227621a15254cb60af6ab) used isolated source revision c51baae and the explicitly configured Next.js adapter. The owner authorized public deployment and storing the service-role credential as a production secret. No paid upgrade was made.

Live checks passed for Home, Collections, About, Contact, Privacy, robots and sitemap. Contact showed the confirmed WhatsApp number and opening hours. Anonymous admin and CSV requests redirected to login. An empty enquiry returned HTTP 400. Authenticated login and successful submissions were tested locally against hosted Supabase before deployment, not on the public domain. Email delivery, real assets, privacy retention wording and automated backup scheduling remain open. The following QA counts predate creation of the permanent owner account.

## Passed

- Next.js production build including TypeScript, lint and local embedded PostgreSQL migrations. Lint reported two JSX tooling notices about awaited link values with zero errors.
- Chrome emulation at 360, 390 and 1440 px checked fonts, click-to-call, keyboard focus, overflow and protected redirects.
- Hosted tests at 390 and 1440 px covered owner login and logout, navigation across all admin sections, and CSV headers. The mobile path tested inactive access denial, creation of a hidden product, exclusion from anonymous reads, rejection of corrupt PNG data and successful PNG conversion and upload.
- Public route tests at 390 and 1440 px covered all six page types with a labelled temporary chair. A valid form submission at each width saved its selected finish and one pending alert. Map requests were excluded from automated route tests.
- Local database tests covered inactive users, policy restrictions, transactional alert rollback and preservation of product snapshots. Three migrations were applied to the hosted database. Public signup was disabled through Supabase config.
- A read-only hosted count after cleanup returned zero products, enquiries, Auth identities and uploaded objects. The five requested categories remain.
- Final isolated Lighthouse mobile run against the local production homepage with a local SITE_URL scored 100 for performance, accessibility, best practices and SEO. An earlier simultaneous browser workload scored 81 performance. The unconfigured preview blocks search indexing. No scores apply to the future live domain or final models.

## Remaining

Verify approved copy, retention policy, owner identity, contact channels, live email delivery and retries, real map pin, hosting, backup automation and a restoration drill. Check detailed admin editing and reordering, larger model validation, failed uploads, product visibility transitions, throttling under the chosen proxy and expiry of long-running sessions before launch.

Supply real imagery, separated chair geometry, room geometry and finish assets. Test actual rendering, material fidelity, label positions, shadows, keyboard and touch navigation, reduced motion, lost WebGL context and low-end physical devices. Measure desktop frame time with the real scenes. The current static placeholder path cannot establish 60 fps.
