---
name: Movebank public source
description: The verified public migration dataset and why the repository route is used instead of direct-read.
---

Movebank’s current direct-read endpoint returns HTTP 401 for public-looking study IDs unless authenticated. The public Data Repository package “HawkWatch International Golden Eagles” is explicitly downloadable, its README identifies Movebank Study ID 171287018, and its GPS CSV is CC0.

**Why:** The app must show real public observations without requiring a paid service or inventing tracks; setting an ID alone is insufficient when direct-read requires authentication.

**How to apply:** Keep `MOVEBANK_STUDY_ID=171287018` for the no-credential public path, preserve the repository source attribution, and only use direct-read for other studies when access is verified.