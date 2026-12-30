/// <reference types="@sveltejs/kit" />

declare global {
	namespace App {
		interface AdminSessionUser {
			id        : string;
			email     : string;
			name      : string;
			avatarUrl : string | null;
			role      : 'SUPER_ADMIN' | 'ADMIN' | 'CUSTOMER';
			isActive  : boolean;
		}

		// interface Error {}
		interface Locals {
			authSession : unknown | null;
			authEmail   : string | null;
			adminUser   : AdminSessionUser | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
