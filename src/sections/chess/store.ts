import type {
  CartItem,
  ChessState,
  Tournament,
  Registration,
  ContactMessage,
  TournamentDraft,
} from './types';

import { useSyncExternalStore } from 'react';

import { listTournaments } from 'src/api/tournament/tournament.api';

import { isEmail, activeFee, withEntryFees, isRegistrationOpen } from './format';
import { loadLocalSwiss } from './swiss-engine';
import { sampleState } from './seed';

// ----------------------------------------------------------------------

const STORAGE_KEY = 'mule-chess.registration.v1';
const SECTION_STATUS_KEY = 'mule-chess.section-status.v1';

let state: ChessState = readStorage() ?? sampleState();
const listeners = new Set<() => void>();

function readStorage(): ChessState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ChessState>;
    if (!Array.isArray(parsed.tournaments)) return null;
    return {
      tournaments: parsed.tournaments,
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      results: Array.isArray(parsed.results) ? parsed.results : sampleState().results,
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    };
  } catch {
    return null;
  }
}

function persist(next: ChessState) {
  state = next;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot() {
  return state;
}

export function useChessState() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function takenSeats(current: ChessState, tournamentId: string, sectionId: string) {
  const registered = current.registrations.filter(
    (item) => item.tournamentId === tournamentId && item.sectionId === sectionId
  ).length;
  const held = current.cart.filter(
    (item) => item.tournamentId === tournamentId && item.sectionId === sectionId
  ).length;
  return registered + held;
}

function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'tournament';
}

function cleanDraft(input: TournamentDraft): TournamentDraft {
  return {
    ...input,
    name: input.name.trim(),
    organizer: input.organizer.trim(),
    street: input.street.trim(),
    city: input.city.trim(),
    state: input.state.trim().toUpperCase(),
    description: input.description.trim(),
    sections: input.sections.map((section) => {
      const priced = withEntryFees({
        ...section,
        name: section.name.trim(),
        earlyFee: Number(section.earlyFee) || 0,
        regularFee: Number(section.regularFee) || 0,
        lateFee: Number(section.lateFee) || 0,
        onsiteFee: Number(section.onsiteFee) || 0,
        earlyDeadline: (section.earlyDeadline || '').trim(),
        earlyDeadlineTime: (section.earlyDeadlineTime || '').trim(),
        regularDeadline: (section.regularDeadline || '').trim(),
        regularDeadlineTime: (section.regularDeadlineTime || '').trim(),
        lateDeadline: (section.lateDeadline || '').trim(),
        lateDeadlineTime: (section.lateDeadlineTime || '').trim(),
        onsiteDeadline: (section.onsiteDeadline || '').trim(),
        onsiteDeadlineTime: (section.onsiteDeadlineTime || '').trim(),
      });
      return { ...priced, capacity: Math.max(1, Number(section.capacity) || 1) };
    }),
  };
}

export function addToCart(input: Omit<CartItem, 'id'>): string | null {
  const tournament = state.tournaments.find((item) => item.id === input.tournamentId);
  if (!tournament) return 'That tournament is no longer listed.';
  if (!isRegistrationOpen(tournament)) return 'Registration is closed.';
  const section = tournament.sections.find((item) => item.id === input.sectionId);
  if (!section) return 'Choose a section.';
  if (!input.firstName.trim() || !input.lastName.trim()) return "Enter the player's first and last name.";
  if (!isEmail(input.email)) return 'Enter a valid email address.';
  if (takenSeats(state, tournament.id, section.id) >= section.capacity) {
    return 'That section is full.';
  }
  const email = input.email.trim().toLowerCase();
  const already =
    state.registrations.some(
      (item) => item.tournamentId === tournament.id && item.email.toLowerCase() === email
    ) ||
    state.cart.some((item) => item.tournamentId === tournament.id && item.email.toLowerCase() === email);
  if (already) return 'This email is already entered for the tournament.';

  const item: CartItem = {
    ...input,
    id: crypto.randomUUID(),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email,
    rating: input.rating.trim(),
    federationId: input.federationId.trim(),
    sectionName: section.name,
    fee: activeFee(section),
  };
  persist({ ...state, cart: [...state.cart, item] });
  return null;
}

export function removeFromCart(id: string) {
  persist({ ...state, cart: state.cart.filter((item) => item.id !== id) });
}

export function confirmCart() {
  const confirmed: Registration[] = [];
  for (const item of state.cart) {
    const tournament = state.tournaments.find((entry) => entry.id === item.tournamentId);
    const section = tournament?.sections.find((entry) => entry.id === item.sectionId);
    if (!tournament || !section) continue;
    confirmed.push({ ...item, sectionName: section.name, fee: activeFee(section), createdAt: new Date().toISOString() });
  }
  persist({
    ...state,
    registrations: [...state.registrations, ...confirmed],
    cart: [],
  });
  return confirmed.length;
}

export function createTournament(input: TournamentDraft) {
  const draft = cleanDraft(input);
  let slug = slugify(draft.name);
  const taken = new Set(state.tournaments.map((item) => item.slug));
  if (taken.has(slug)) slug = `${slug}-${state.tournaments.length + 1}`;
  const tournament: Tournament = { ...draft, id: crypto.randomUUID(), slug };
  persist({ ...state, tournaments: [...state.tournaments, tournament] });
  return tournament;
}

export function updateTournament(id: string, input: TournamentDraft) {
  const draft = cleanDraft(input);
  const current = state.tournaments.find((item) => item.id === id);
  if (!current) return null;
  const tournament: Tournament = { ...current, ...draft, id: current.id, slug: current.slug };
  persist({
    ...state,
    tournaments: state.tournaments.map((item) => (item.id === id ? tournament : item)),
  });
  return tournament;
}

export function deleteTournament(id: string) {
  persist({
    ...state,
    tournaments: state.tournaments.filter((item) => item.id !== id),
    registrations: state.registrations.filter((item) => item.tournamentId !== id),
    cart: state.cart.filter((item) => item.tournamentId !== id),
    results: state.results.filter((item) => item.tournamentId !== id),
  });
}

export function removeRegistration(id: string) {
  persist({ ...state, registrations: state.registrations.filter((item) => item.id !== id) });
}

export function sendMessage(input: Omit<ContactMessage, 'id' | 'createdAt'>) {
  const message: ContactMessage = {
    ...input,
    name: input.name.trim(),
    email: input.email.trim(),
    message: input.message.trim(),
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  persist({ ...state, messages: [message, ...state.messages] });
}

function readStatusOverrides(): Record<string, 'IN_PROGRESS' | 'COMPLETED'> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SECTION_STATUS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, 'IN_PROGRESS' | 'COMPLETED'>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function setSectionStatus(tournamentId: string, sectionId: string, status: 'IN_PROGRESS' | 'COMPLETED') {
  if (typeof window !== 'undefined') {
    const overrides = readStatusOverrides();
    overrides[`${tournamentId}:${sectionId}`] = status;
    window.localStorage.setItem(SECTION_STATUS_KEY, JSON.stringify(overrides));
  }
  persist({
    ...state,
    tournaments: state.tournaments.map((tournament) => {
      if (tournament.id !== tournamentId) return tournament;
      return {
        ...tournament,
        sections: tournament.sections.map((section) => (section.id === sectionId ? { ...section, status } : section)),
      };
    }),
  });
}

function withPairingStatus<T extends { id: string; sections: { id: string; rounds?: number; status?: string }[] }>(tournaments: T[]): T[] {
  const overrides = readStatusOverrides();
  return tournaments.map((tournament) => ({
    ...tournament,
    sections: tournament.sections.map((section) => {
      const swiss = loadLocalSwiss(tournament.id, section.id, section.rounds ?? 0);
      const override = overrides[`${tournament.id}:${section.id}`];
      if (section.status === 'COMPLETED' || swiss.status === 'FINISHED' || override === 'COMPLETED') {
        return swiss.status === 'FINISHED' || override === 'COMPLETED' ? { ...section, status: 'COMPLETED' as const } : section;
      }
      if (swiss.currentRoundNumber > 0 || override === 'IN_PROGRESS') return { ...section, status: 'IN_PROGRESS' as const };
      return section;
    }),
  }));
}

export async function refreshTournamentsFromApi() {
  const tournaments = withPairingStatus((await listTournaments()).map((tournament) => ({
    ...tournament,
    street: tournament.street || '',
    sections: (tournament.sections || []).map(withEntryFees),
  })));
  persist({ ...state, tournaments });
  return tournaments;
}

if (typeof window !== 'undefined') {
  refreshTournamentsFromApi().catch(() => undefined);
}

export function restoreSampleEvents() {
  const sample = sampleState();
  persist({
    ...state,
    tournaments: sample.tournaments,
    registrations: sample.registrations,
    results: sample.results,
    cart: [],
  });
}
