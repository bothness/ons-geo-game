import { PUBLIC_APP_ENV } from "$env/static/public";
import { app_url } from "../app.config.js";

export const prerender = PUBLIC_APP_ENV !== "preview";
export const trailingSlash = "always";

export function load({ url }) {
	const appUrl = new URL(app_url);
	const appPath = appUrl.pathname.replace(/\/$/, ""); // '' or '/my-app'

	const pathname = url.pathname;
	const relativePath =
		appPath && (pathname === appPath || pathname.startsWith(appPath + "/"))
			? pathname.slice(appPath.length) || "/"
			: pathname;

	return {
		// This title and description will populate the page metadata
		// You can override these layout-level values using per-route +page.js load functions
		pageTitle: "Guess the geography",
		pageDescription:
			"Can you name a place from its outline? A geography guessing game for local authorities, constituencies, wards and built-up areas across the UK.",
		canonicalUrl: appUrl.origin + appPath + relativePath
	};
}
