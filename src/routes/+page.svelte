<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { db } from '$lib/db';
	import Auth from '$lib/components/Auth.svelte';
	import type { User } from '@instantdb/core';

	let isLoading = $state(true);
	let user = $state<User | null>(null);
	let productions = $state<any[]>([]);

	onMount(() => {
		if (!db) return;

		// Subscribe to auth state
		const authUnsub = db.subscribeAuth((authState) => {
			isLoading = authState.isLoading;
			user = authState.user;
		});

		// Subscribe to productions query
		const queryUnsub = db.subscribeQuery({ productions: {} }, (result) => {
			if (result.data?.productions) {
				productions = result.data.productions;
			}
		});

		return () => {
			authUnsub();
			queryUnsub();
		};
	});

	function handleSignOut() {
		db?.auth.signOut();
	}

	function handleNewProduction() {
		goto('/productions/new');
	}

	function handleProductionClick(productionId: string) {
		goto(`/productions/${productionId}`);
	}

	function formatDate(timestamp: number) {
		return new Date(timestamp).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
	}
</script>

{#if !db}
	<div class="flex min-h-screen items-center justify-center">
		<div class="text-gray-600">Loading...</div>
	</div>
{:else if isLoading}
	<div class="flex min-h-screen items-center justify-center">
		<div class="text-gray-600">Loading...</div>
	</div>
{:else if !user}
	<Auth />
{:else}
	<div class="min-h-screen bg-gray-50">
		<header class="border-b bg-white shadow-sm">
			<div class="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
				<div class="flex items-center justify-between">
					<h1 class="text-2xl font-bold text-gray-900">Productions</h1>
					<div class="flex items-center gap-4">
						<span class="text-sm text-gray-600">
							{user.isGuest ? 'Guest User' : user.email}
						</span>
						<button
							onclick={handleSignOut}
							class="rounded-md bg-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-300"
						>
							Sign out
						</button>
					</div>
				</div>
			</div>
		</header>

		<main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
			<div class="mb-6 flex items-center justify-between">
				<h2 class="text-lg font-semibold text-gray-900">Your Productions</h2>
				<button
					onclick={handleNewProduction}
					class="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white transition hover:bg-blue-700"
				>
					New Production
				</button>
			</div>

			{#if productions && productions.length > 0}
				<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
					{#each productions.toSorted((a, b) => b.createdAt - a.createdAt) as production (production.id)}
						<button
							onclick={() => handleProductionClick(production.id)}
							class="rounded-lg border border-gray-200 bg-white p-6 text-left shadow-sm transition hover:border-blue-500 hover:shadow-md"
						>
							<h3 class="text-lg font-semibold text-gray-900">{production.name}</h3>
							<div class="mt-3 space-y-1 text-sm text-gray-600">
								<p>Start: {formatDate(production.startDate)}</p>
								<p>First Show: {formatDate(production.firstShowDate)}</p>
								<p>Closing: {formatDate(production.closingDate)}</p>
							</div>
							<div class="mt-4 text-xs text-gray-500">
								Created {formatDate(production.createdAt)}
							</div>
						</button>
					{/each}
				</div>
			{:else}
				<div class="rounded-lg border-2 border-dashed border-gray-300 bg-white p-12 text-center">
					<h3 class="text-lg font-medium text-gray-900">No productions yet</h3>
					<p class="mt-2 text-sm text-gray-600">
						Get started by creating your first production.
					</p>
					<button
						onclick={handleNewProduction}
						class="mt-4 rounded-md bg-blue-600 px-4 py-2 font-semibold text-white transition hover:bg-blue-700"
					>
						Create Production
					</button>
				</div>
			{/if}
		</main>
	</div>
{/if}
