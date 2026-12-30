import { betterAuth } from 'better-auth';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { serverEnv } from '$lib/config/server-env';

export const auth = betterAuth({
	baseURL         : serverEnv.PUBLIC_APP_URL,
	secret          : serverEnv.BETTER_AUTH_SECRET,
	socialProviders : {
		google : {
			clientId     : serverEnv.GOOGLE_CLIENT_ID,
			clientSecret : serverEnv.GOOGLE_CLIENT_SECRET,
		},
	},
	plugins         : [ sveltekitCookies( getRequestEvent ) ],
});
