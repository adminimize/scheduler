import { init } from '@instantdb/core';
import { browser } from '$app/environment';

const APP_ID = '80e11bdf-3211-4f94-b50e-ea30c97b0607';

// Define schema types
type Schema = {
	productions: {
		id: string;
		name: string;
		startDate: number;
		firstShowDate: number;
		closingDate: number;
		createdAt: number;
		owner: string;
	};
	scheduleEntries: {
		id: string;
		productionId: string;
		date: number;
		startTime: string;
		duration: number;
		type: string;
		location: string;
		notes: string;
		createdAt: number;
	};
	dailies: {
		id: string;
		productionId: string;
		scheduleEntryId: string;
		date: number;
		title: string;
		notes: string;
		createdAt: number;
		owner: string;
	};
};

// Initialize the database (only in browser)
export const db = browser ? init<Schema>({ appId: APP_ID }) : null;
