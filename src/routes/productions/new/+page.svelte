<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { db } from '$lib/db';
	import type { User } from '@instantdb/core';

	let isLoading = $state(true);
	let user = $state<User | null>(null);

	let name = $state('');
	let startDate = $state('');
	let firstShowDate = $state('');
	let closingDate = $state('');

	let validationError = $state('');

	onMount(() => {
		if (!db) return;

		const authUnsub = db.subscribeAuth((authState) => {
			isLoading = authState.isLoading;
			user = authState.user;

			// Redirect if not logged in
			if (!authState.isLoading && !authState.user) {
				goto('/');
			}
		});

		return () => {
			authUnsub();
		};
	});

	function validateDates(): boolean {
		validationError = '';

		if (!startDate || !firstShowDate || !closingDate) {
			validationError = 'All dates are required';
			return false;
		}

		const start = new Date(startDate).getTime();
		const firstShow = new Date(firstShowDate).getTime();
		const closing = new Date(closingDate).getTime();

		if (firstShow < start) {
			validationError = 'First show date must be on or after start date';
			return false;
		}

		if (closing < firstShow) {
			validationError = 'Closing date must be on or after first show date';
			return false;
		}

		return true;
	}

	function handleSubmit(e: Event) {
		e.preventDefault();

		if (!validateDates() || !db || !user) return;

		const productionId = crypto.randomUUID();

		db.transact([
			db.tx.productions[productionId].update({
				name: name.trim(),
				startDate: new Date(startDate).getTime(),
				firstShowDate: new Date(firstShowDate).getTime(),
				closingDate: new Date(closingDate).getTime(),
				createdAt: Date.now(),
				owner: user.id
			})
		]);

		goto(`/productions/${productionId}`);
	}

	function handleCancel() {
		goto('/');
	}
</script>

{#if !db || isLoading}
	<div class="flex min-h-screen items-center justify-center">
		<div class="text-gray-600">Loading...</div>
	</div>
{:else}
	<div class="min-h-screen bg-gray-50">
		<header class="border-b bg-white shadow-sm">
			<div class="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
				<h1 class="text-2xl font-bold text-gray-900">New Production</h1>
			</div>
		</header>

		<main class="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
			<div class="rounded-lg bg-white p-8 shadow-md">
				<form onsubmit={handleSubmit} class="space-y-6">
					<div>
						<label for="name" class="block text-sm font-medium text-gray-700">
							Production Name
						</label>
						<input
							id="name"
							type="text"
							bind:value={name}
							required
							placeholder="e.g., Hamlet"
							class="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
						/>
					</div>

					<div class="grid gap-6 sm:grid-cols-3">
						<div>
							<label for="startDate" class="block text-sm font-medium text-gray-700">
								Start Date
							</label>
							<input
								id="startDate"
								type="date"
								bind:value={startDate}
								required
								class="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
							/>
						</div>

						<div>
							<label for="firstShowDate" class="block text-sm font-medium text-gray-700">
								First Show
							</label>
							<input
								id="firstShowDate"
								type="date"
								bind:value={firstShowDate}
								required
								class="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
							/>
						</div>

						<div>
							<label for="closingDate" class="block text-sm font-medium text-gray-700">
								Closing
							</label>
							<input
								id="closingDate"
								type="date"
								bind:value={closingDate}
								required
								class="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
							/>
						</div>
					</div>

					{#if validationError}
						<div class="rounded-md bg-red-50 p-3">
							<p class="text-sm text-red-800">{validationError}</p>
						</div>
					{/if}

					<div class="flex gap-3">
						<button
							type="submit"
							class="flex-1 rounded-md bg-blue-600 px-4 py-2 font-semibold text-white transition hover:bg-blue-700"
						>
							Create Production
						</button>
						<button
							type="button"
							onclick={handleCancel}
							class="rounded-md border border-gray-300 bg-white px-4 py-2 font-semibold text-gray-700 transition hover:bg-gray-50"
						>
							Cancel
						</button>
					</div>
				</form>
			</div>
		</main>
	</div>
{/if}
