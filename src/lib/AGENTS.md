# src/lib

- Usecase search data (title, description, canonical name address, share image, sitemap entries, server-rendered summary) comes from `src/lib/usecaseSeo.ts`, which lists exactly the signed-out `/usecases` catalog; other usecases stay noindex. Routes pass the same values to the shared page as `pageMeta`, because it rewrites head tags after load. Share images are rendered by `scripts/usecase-share-images.py` and listed in `src/lib/usecaseShareImages.ts`.
