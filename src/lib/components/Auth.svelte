<script lang="ts">
	import { db } from '$lib/db';

	function handleGuestSignIn() {
		if (!db) return;

		db.auth
			.signInAsGuest()
			.catch((err: { body?: { message?: string } }) =>
				alert('Error signing in: ' + (err.body?.message || 'Unknown error'))
			);
	}
</script>

<div class="flex min-h-screen items-center justify-center bg-gray-50">
	<div class="w-full max-w-md space-y-8 rounded-lg bg-white px-8 py-12 shadow-md">
		<div class="text-center">
			<h2 class="text-3xl font-bold text-gray-900">Welcome to Dailies</h2>
			<p class="mt-2 text-sm text-gray-600">
				Create and manage your theatre production dailies
			</p>
		</div>

		<div>
			<button
				type="button"
				onclick={handleGuestSignIn}
				class="w-full rounded-md bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
			>
				Continue as Guest
			</button>
		</div>

		<p class="text-center text-xs text-gray-500">
			Start creating dailies right away. You can create a full account later to save your work
			permanently.
		</p>
	</div>
</div>
