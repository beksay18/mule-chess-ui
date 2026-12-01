import type { SwissEntry, SwissState, SwissRound, SwissPlayer, SwissResultCode } from 'src/sections/chess/swiss-engine';

import { axios } from '../http';
import { ENDPOINTS } from '../constant';

function player(raw: SwissPlayer | null): SwissPlayer | null {
  if (!raw) return null;
  return { ...raw, id: String(raw.id), rating: raw.rating ?? null, federationId: raw.federationId ?? '' };
}

function state(raw: SwissState): SwissState {
  return {
    sectionId: String(raw.sectionId),
    totalRounds: raw.totalRounds,
    currentRoundNumber: raw.currentRoundNumber,
    status: raw.status,
    players: (raw.players ?? []).map((item) => player(item)!),
    rounds: (raw.rounds ?? []).map((round: SwissRound) => ({
      id: String(round.id),
      number: round.number,
      status: round.status,
      pairings: (round.pairings ?? []).map((pairing) => ({
        id: String(pairing.id),
        board: pairing.board,
        white: player(pairing.white),
        black: player(pairing.black),
        result: pairing.result ?? null,
        bye: Boolean(pairing.bye),
      })),
    })),
    standings: (raw.standings ?? []).map((row) => ({
      ...row,
      playerId: String(row.playerId),
      rating: row.rating ?? null,
    })),
  };
}

export const getSwissRequest = (tournamentId: string, sectionId: string): Promise<SwissState> =>
  axios.get<SwissState>(ENDPOINTS.TOURNAMENT.SWISS(tournamentId, sectionId)).then(({ data }) => state(data));

export const startSwissRoundRequest = (tournamentId: string, sectionId: string, players: SwissEntry[]): Promise<SwissState> =>
  axios.post<SwissState>(ENDPOINTS.TOURNAMENT.SWISS_ROUND(tournamentId, sectionId), { players }).then(({ data }) => state(data));

export const recordSwissResultRequest = (tournamentId: string, sectionId: string, pairingId: string, result: SwissResultCode): Promise<SwissState> =>
  axios.put<SwissState>(ENDPOINTS.TOURNAMENT.SWISS_RESULT(tournamentId, sectionId, pairingId), { result }).then(({ data }) => state(data));

export const completeSwissRoundRequest = (tournamentId: string, sectionId: string, roundNumber: number): Promise<SwissState> =>
  axios.post<SwissState>(ENDPOINTS.TOURNAMENT.SWISS_COMPLETE(tournamentId, sectionId, roundNumber)).then(({ data }) => state(data));

export const withdrawSwissPlayerRequest = (tournamentId: string, sectionId: string, playerId: string): Promise<SwissState> =>
  axios.post<SwissState>(ENDPOINTS.TOURNAMENT.SWISS_WITHDRAW(tournamentId, sectionId, playerId)).then(({ data }) => state(data));

export const reinstateSwissPlayerRequest = (tournamentId: string, sectionId: string, playerId: string): Promise<SwissState> =>
  axios.post<SwissState>(ENDPOINTS.TOURNAMENT.SWISS_REINSTATE(tournamentId, sectionId, playerId)).then(({ data }) => state(data));
