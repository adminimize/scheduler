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

	// Calendar state
	let currentMonth = $state(new Date());
	let calendarDays = $derived.by(() => {
		if (!production) return [];

		const startDate = new Date(production.startDate);
		const closingDate = new Date(production.closingDate);

		// Get the first day of the month we're viewing
		const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
		const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

		// Adjust to show full weeks
		const calendarStart = new Date(monthStart);
		calendarStart.setDate(monthStart.getDate() - monthStart.getDay());

		const calendarEnd = new Date(monthEnd);
		calendarEnd.setDate(monthEnd.getDate() + (6 - monthEnd.getDay()));

		const days = [];
		const current = new Date(calendarStart);

		while (current <= calendarEnd) {
			const dayTimestamp = new Date(current.getFullYear(), current.getMonth(), current.getDate()).getTime();
			const isInRange = dayTimestamp >= new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()).getTime() &&
											 dayTimestamp <= new Date(closingDate.getFullYear(), closingDate.getMonth(), closingDate.getDate()).getTime();
			const isCurrentMonth = current.getMonth() === currentMonth.getMonth();

			// Check if this day has schedule entries
			const daySchedules = scheduleEntries.filter(entry => {
				const entryDate = new Date(entry.date);
				return entryDate.getFullYear() === current.getFullYear() &&
							 entryDate.getMonth() === current.getMonth() &&
							 entryDate.getDate() === current.getDate();
			});

			days.push({
				date: new Date(current),
				timestamp: dayTimestamp,
				isInRange,
				isCurrentMonth,
				hasSchedule: daySchedules.length > 0
			});

			current.setDate(current.getDate() + 1);
		}

		return days;
	});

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
					// Set initial month to start date
					if (!currentMonth || currentMonth.getTime() === new Date().getTime()) {
						currentMonth = new Date(production.startDate);
					}
				}
			}
		);

		const scheduleQueryUnsub = db.subscribeQuery(
			{ scheduleEntries: { $: { where: { productionId: productionId } } } },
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

	function handleDayClick(day: any) {
		if (!day.isInRange) return;

		const dateStr = day.date.toISOString().split('T')[0];
		goto(`/productions/${productionId}/${dateStr}`);
	}

	function handlePreviousMonth() {
		currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
	}

	function handleNextMonth() {
		currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
	}

	function handleBackToProductions() {
		goto('/');
	}

	function formatMonthYear() {
		return currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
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
				<div class="flex items-center justify-between">
					<div>
						<button
							onclick={handleBackToProductions}
							class="mb-1 text-sm text-gray-600 hover:text-gray-900"
						>
							← Back to Productions
						</button>
						<h1 class="text-2xl font-bold text-gray-900">{production.name}</h1>
					</div>
				</div>
			</div>
		</header>

		<main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
			<!-- Calendar Navigation -->
			<div class="mb-6 flex items-center justify-between">
				<button
					onclick={handlePreviousMonth}
					class="rounded-md border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 transition hover:bg-gray-50"
				>
					Previous
				</button>
				<h2 class="text-xl font-semibold text-gray-900">{formatMonthYear()}</h2>
				<button
					onclick={handleNextMonth}
					class="rounded-md border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 transition hover:bg-gray-50"
				>
					Next
				</button>
			</div>

			<!-- Calendar Grid -->
			<div class="overflow-hidden rounded-lg bg-white shadow">
				<!-- Day Headers -->
				<div class="grid grid-cols-7 gap-px border-b border-gray-200 bg-gray-200">
					{#each ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as day}
						<div class="bg-white px-3 py-2 text-center text-sm font-semibold text-gray-900">
							{day}
						</div>
					{/each}
				</div>

				<!-- Calendar Days -->
				<div class="grid grid-cols-7 gap-px bg-gray-200">
					{#each calendarDays as day (day.timestamp)}
						<button
							onclick={() => handleDayClick(day)}
							disabled={!day.isInRange}
							class="min-h-24 bg-white p-2 text-left transition {day.isInRange
								? 'cursor-pointer hover:bg-blue-50'
								: 'cursor-not-allowed bg-gray-50'} {!day.isCurrentMonth ? 'opacity-40' : ''}"
						>
							<div class="text-sm font-medium {day.isInRange ? 'text-gray-900' : 'text-gray-400'}">
								{day.date.getDate()}
							</div>
							{#if day.hasSchedule && day.isInRange}
								<div class="mt-1 flex gap-1">
									<div class="h-2 w-2 rounded-full bg-blue-600"></div>
								</div>
							{/if}
						</button>
					{/each}
				</div>
			</div>

			<!-- Production Info -->
			<div class="mt-6 rounded-lg bg-white p-6 shadow">
				<h3 class="text-lg font-semibold text-gray-900">Production Details</h3>
				<div class="mt-3 grid gap-4 sm:grid-cols-3">
					<div>
						<p class="text-sm text-gray-600">Start Date</p>
						<p class="font-medium text-gray-900">
							{new Date(production.startDate).toLocaleDateString()}
						</p>
					</div>
					<div>
						<p class="text-sm text-gray-600">First Show</p>
						<p class="font-medium text-gray-900">
							{new Date(production.firstShowDate).toLocaleDateString()}
						</p>
					</div>
					<div>
						<p class="text-sm text-gray-600">Closing</p>
						<p class="font-medium text-gray-900">
							{new Date(production.closingDate).toLocaleDateString()}
						</p>
					</div>
				</div>
			</div>
		</main>
	</div>
{/if}
