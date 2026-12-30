import { createAuthClient } from 'better-auth/svelte';
import { clientEnv } from '$lib/config/client-env';

export const authClient = createAuthClient({
	baseURL : clientEnv.PUBLIC_APP_URL,
});
