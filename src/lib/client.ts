import { createAuthClient } from 'better-auth/svelte';
import { clientEnv } from '$lib/config/client-env';

export const authClient = createAuthClient({
	baseURL : typeof window !== 'undefined' ? window.location.origin : clientEnv.PUBLIC_APP_URL,
});
