# Moonlit Post

## Run locally

On Windows double-click Open Website.cmd. Alternatively run `node local.cjs` with Node.js 22.12 or newer from this folder. No npm install is needed locally.

- Main site http://127.0.0.1:4188/
- Editor http://127.0.0.1:4188/admin

The default local username is dane. ADMIN_USERNAME overrides it. The starter password is the one requested by the owner. Its salted scrypt hash is in login.json. Set ADMIN_PASSWORD to a long unique secret before exposing the editor to the internet. Anyone who guesses it can replace the public story or redirect replies. Only the most recent sign-in remains active. Sign out when finished.

## Publish from GitHub

1. Extract the project and put its contents at the root of a private GitHub repository. Include netlify.toml, package.json, site and netlify. Never upload .local-data, .env or your own password. The initial story and names are in site/defaults.json.
2. In Netlify select Add new project, Import a Git repository, then GitHub. Select that repository. The included netlify.toml sets the build command to `node build.cjs`, the publish directory to public and the functions directory to netlify/functions. Use the repository root as base.
3. In Project configuration → Environment variables, add ADMIN_USERNAME and ADMIN_PASSWORD. Set the username and a unique password in the Netlify dashboard, with Functions access in the production context. The editor stays locked online until ADMIN_PASSWORD is set. Deploy again after changing either value. Old sessions expire on the updated site. Keep secrets out of GitHub.
4. Visit /admin on the deployed domain. Edit the story and click Publish changes. Reload / on a second device to check it. The editor has no link on the main site. Netlify Blobs stores one published story per site. Redeploys keep it. For a different couple use New template and review the whole story before publishing.
5. Local and deployed storage are independent. To transfer edits, Save JSON locally and Import JSON on the deployed admin page, then Publish changes. Export website creates an offline snapshot that cannot receive later edits.

## Editing

The flower accepts up to 256 lines of text in the form Language|Phrase. The first five appear in close-up. There are 142 starter entries. Usage varies by region, formality and gender. Review the translations that matter most to you. Script coverage depends on fonts on the visitor’s device.

WhatsApp destination accepts a national number with a selected country, or a pasted international number with +. Check the preview before publishing. A blank number opens the chat chooser. The visitor must send the reply themselves. The site has no inbox. All published text, phone numbers and uploaded image metadata are public.

## Dependencies

The browser loads Three.js, Cormorant Garamond and libphonenumber-js from this package. See the included licenses. Netlify installs @netlify/blobs during its build.
