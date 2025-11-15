<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { db } from '$lib/db';
	import type { User } from '@instantdb/core';

	let isLoading = $state(true);
	let user = $state<User | null>(null);
	let production = $state<any>(null);
	let scheduleEntries = $state<any[]>([]);

	let productionId = $derived($page.params.id);
	let dateParam = $derived($page.params.date);
	let selectedDate = $derived(new Date(dateParam).getTime());

	// New schedule entry form
	let newEntry = $state({
		type: 'Rehearsal',
		startTime: '10:00',
		duration: 2,
		location: '',
		notes: ''
	});

	const scheduleTypes = ['Rehearsal', 'Performance', 'Tech', 'Dress Rehearsal', 'Dark Day', 'Other'];

	onMount(() => {
		if (!db) return;

		const authUnsub = db.subscribeAuth((authState) => {
			isLoading = authState.isLoading;
			user = authState.user;

			if (!authState.isLoading && !authState.user) {
				goto('/');
			}
		});

		const prodQueryUnsub = db.subscribeQuery(
			{ productions: { $: { where: { id: productionId } } } },
			(result) => {
				if (result.data?.productions && result.data.productions.length > 0) {
					production = result.data.productions[0];
				}
			}
		);

		const scheduleQueryUnsub = db.subscribeQuery(
			{
				scheduleEntries: {
					$: { where: { productionId: productionId, date: selectedDate } }
				}
			},
			(result) => {
				if (result.data?.scheduleEntries) {
					scheduleEntries = result.data.scheduleEntries;
				}
			}
		);

		return () => {
			authUnsub();
			prodQueryUnsub();
			scheduleQueryUnsub();
		};
	});

	function calculateEndTime(startTime: string, durationHours: number): string {
		const [hours, minutes] = startTime.split(':').map(Number);
		const startMinutes = hours * 60 + minutes;
		const endMinutes = startMinutes + durationHours * 60;

		const endHours = Math.floor(endMinutes / 60) % 24;
		const endMins = endMinutes % 60;

		return `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;
	}

	function handleAddEntry() {
		if (!db || !newEntry.startTime || !newEntry.duration) return;

		db.transact([
			db.tx.scheduleEntries[crypto.randomUUID()].update({
				productionId,
				date: selectedDate,
				type: newEntry.type,
				startTime: newEntry.startTime,
				duration: newEntry.duration,
				location: newEntry.location.trim(),
				notes: newEntry.notes.trim(),
				createdAt: Date.now()
			})
		]);

		// Reset form
		newEntry = {
			type: 'Rehearsal',
			startTime: '10:00',
			duration: 2,
			location: '',
			notes: ''
		};
	}

	function handleDeleteEntry(entryId: string) {
		if (!db) return;
		db.transact([db.tx.scheduleEntries[entryId].delete()]);
	}

	function handleBackToCalendar() {
		goto(`/productions/${productionId}`);
	}

	function formatDate() {
		return new Date(selectedDate).toLocaleDateString('en-US', {
			weekday: 'long',
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
	}
</script>

{#if !db || isLoading || !production}
	<div class="flex min-h-screen items-center justify-center">
		<div class="text-gray-600">Loading...</div>
	</div>
{:else}
	<div class="min-h-screen bg-gray-50">
		<header class="border-b bg-white shadow-sm">
			<div class="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
				<button
					onclick={handleBackToCalendar}
					class="mb-1 text-sm text-gray-600 hover:text-gray-900"
				>
					← Back to Calendar
				</button>
				<h1 class="text-2xl font-bold text-gray-900">{production.name}</h1>
				<p class="text-sm text-gray-600">{formatDate()}</p>
			</div>
		</header>

		<main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
			<!-- Schedule Entries Table -->
			<div class="mb-8 overflow-hidden rounded-lg bg-white shadow">
				<div class="border-b border-gray-200 px-6 py-4">
					<h2 class="text-lg font-semibold text-gray-900">Daily Schedule</h2>
				</div>

				{#if scheduleEntries.length > 0}
					<div class="overflow-x-auto">
						<table class="w-full">
							<thead class="bg-gray-50">
								<tr>
									<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
										>Type</th
									>
									<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
										>Start Time</th
									>
									<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
										>Duration (hrs)</th
									>
									<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
										>End Time</th
									>
									<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
										>Location</th
									>
									<th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
										>Notes</th
									>
									<th class="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500"
										>Actions</th
									>
								</tr>
							</thead>
							<tbody class="divide-y divide-gray-200 bg-white">
								{#each scheduleEntries.toSorted((a, b) => a.startTime.localeCompare(b.startTime)) as entry (entry.id)}
									<tr>
										<td class="whitespace-nowrap px-6 py-4 text-sm text-gray-900">{entry.type}</td>
										<td class="whitespace-nowrap px-6 py-4 text-sm text-gray-900">{entry.startTime}</td>
										<td class="whitespace-nowrap px-6 py-4 text-sm text-gray-900">{entry.duration}</td>
										<td class="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
											{calculateEndTime(entry.startTime, entry.duration)}
										</td>
										<td class="px-6 py-4 text-sm text-gray-900">{entry.location || '-'}</td>
										<td class="px-6 py-4 text-sm text-gray-900">{entry.notes || '-'}</td>
										<td class="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
											<button
												onclick={() => handleDeleteEntry(entry.id)}
												class="text-red-600 hover:text-red-900"
											>
												Delete
											</button>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<div class="px-6 py-12 text-center">
						<p class="text-gray-500">No schedule entries for this day yet.</p>
					</div>
				{/if}
			</div>

			<!-- Add New Entry Form -->
			<div class="rounded-lg bg-white p-6 shadow">
				<h3 class="mb-4 text-lg font-semibold text-gray-900">Add Schedule Entry</h3>

				<form
					onsubmit={(e) => {
						e.preventDefault();
						handleAddEntry();
					}}
					class="grid gap-4 sm:grid-cols-2 lg:grid-cols-6"
				>
					<div>
						<label for="type" class="block text-sm font-medium text-gray-700">Type</label>
						<select
							id="type"
							bind:value={newEntry.type}
							class="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
						>
							{#each scheduleTypes as type}
								<option value={type}>{type}</option>
							{/each}
						</select>
					</div>

					<div>
						<label for="startTime" class="block text-sm font-medium text-gray-700">Start Time</label>
						<input
							id="startTime"
							type="time"
							bind:value={newEntry.startTime}
							required
							class="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
						/>
					</div>

					<div>
						<label for="duration" class="block text-sm font-medium text-gray-700">Duration (hrs)</label>
						<input
							id="duration"
							type="number"
							bind:value={newEntry.duration}
							min="0.5"
							step="0.5"
							required
							class="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
						/>
					</div>

					<div>
						<label for="endTime" class="block text-sm font-medium text-gray-700">End Time</label>
						<input
							id="endTime"
							type="text"
							value={calculateEndTime(newEntry.startTime, newEntry.duration)}
							disabled
							class="mt-1 w-full rounded-md border-gray-300 bg-gray-50 shadow-sm"
						/>
					</div>

					<div class="sm:col-span-2">
						<label for="location" class="block text-sm font-medium text-gray-700">Location</label>
						<input
							id="location"
							type="text"
							bind:value={newEntry.location}
							placeholder="Studio A, Main Stage, etc."
							class="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
						/>
					</div>

					<div class="sm:col-span-2 lg:col-span-5">
						<label for="notes" class="block text-sm font-medium text-gray-700">Notes</label>
						<input
							id="notes"
							type="text"
							bind:value={newEntry.notes}
							placeholder="Working on Act 2, Scene 3..."
							class="mt-1 w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
						/>
					</div>

					<div class="flex items-end">
						<button
							type="submit"
							class="w-full rounded-md bg-blue-600 px-4 py-2 font-semibold text-white transition hover:bg-blue-700"
						>
							Add Entry
						</button>
					</div>
				</form>
			</div>
		</main>
	</div>
{/if}
