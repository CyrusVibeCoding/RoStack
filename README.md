# RoStack

RoStack is a Next.js App Router prototype of a Roblox developer resource library. It includes 18 example resources and nine sample creators, with original generated preview art and three small downloadable companion files.

## Run locally

Requires Node.js 20.9 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Run `npm run typecheck` for TypeScript verification or `npm run build` for a production build.

Use Ctrl+K or Cmd+K to open the resource search. Search, category selection, sorting, and filters run against the local catalog. Bookmarks, likes, follows, comments, the demo display name, and theme preferences are stored in the browser. The submission form validates and previews local files. It does not publish or persist uploads.

## Preview art

The preview images and creator avatars were generated with the built-in ImageGen tool and exported as local WebP files. The resource prompts covered Roblox-style inventory interfaces, maps, combat VFX and animations, scripting and system references, game key art, low-poly props, lighting studies, and a sound-design cue sheet. Creator avatars use original stylized blocky portraits.

