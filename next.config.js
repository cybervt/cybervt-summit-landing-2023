/* eslint-disable unicorn/prefer-module -- GitHub Pages' configure-pages action
   parses this file and injects `basePath`, so it has to stay CommonJS. */
/** @type {import('next').NextConfig} */
module.exports = {
	experimental: {
		// Next 12.2 spelling of `images.unoptimized` — required for `next export`
		// (GitHub Pages has no image optimizer). The Pages workflow injects the
		// same flag, so this only matters for local builds.
		images: {
			unoptimized: true,
		},
	},
	// /high-roller/ instead of /high-roller.html so the URLs work on Pages.
	trailingSlash: true,
	reactStrictMode: true,
};
