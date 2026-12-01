export type SwissResultCode =
  | 'WHITE_WIN'
  | 'BLACK_WIN'
  | 'DRAW'
  | 'WHITE_FORFEIT'
  | 'BLACK_FORFEIT'
  | 'DOUBLE_FORFEIT'
  | 'BYE';

export type SwissPlayer = {
  id: string;
  entryKey: string;
  firstName: string;
  lastName: string;
  federationId: string;
  rating: number | null;
  withdrawn: boolean;
};

export type SwissPairing = {
  id: string;
  board: number;
  white: SwissPlayer | null;
  black: SwissPlayer | null;
  result: SwissResultCode | null;
  bye: boolean;
};

export type SwissRound = {
  id: string;
  number: number;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  pairings: SwissPairing[];
};

export type SwissStanding = {
  place: number;
  playerId: string;
  name: string;
  rating: number | null;
  score: number;
  buchholz: number;
  withdrawn: boolean;
};

export type SwissState = {
  sectionId: string;
  totalRounds: number;
  currentRoundNumber: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'FINISHED';
  players: SwissPlayer[];
  rounds: SwissRound[];
  standings: SwissStanding[];
};

export type SwissEntry = {
  entryKey: string;
  firstName: string;
  lastName: string;
  federationId: string;
  rating: number | null;
};

type EnginePlayer = { id: string; name: string; rating: number | null; withdrawn: boolean };
type EngineGame = { round: number; whiteId: string; blackId: string | null; result: SwissResultCode };
type Draft = { board: number; whiteId: string; blackId: string | null; bye: boolean };

const STORAGE_KEY = 'mule-chess.swiss.v1';
const SEARCH_LIMIT = 250_000;

type StoredSection = {
  totalRounds: number;
  nextId: number;
  players: SwissPlayer[];
  rounds: SwissRound[];
};

function readStore(): Record<string, StoredSection> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredSection>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, StoredSection>) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function sectionKey(tournamentId: string, sectionId: string) {
  return `${tournamentId}:${sectionId}`;
}

function playerName(player: Pick<SwissPlayer, 'firstName' | 'lastName'>) {
  return `${player.lastName}, ${player.firstName}`.trim();
}

function scoreFor(playerId: string, games: EngineGame[]) {
  let score = 0;
  games.forEach((game) => {
    if (!game.whiteId) return;
    if (!game.blackId) {
      if (game.whiteId === playerId) score += 1;
      return;
    }
    const white = game.whiteId === playerId;
    const black = game.blackId === playerId;
    if (!white && !black) return;
    if (game.result === 'WHITE_WIN' || game.result === 'BLACK_FORFEIT') score += white ? 1 : 0;
    else if (game.result === 'BLACK_WIN' || game.result === 'WHITE_FORFEIT') score += black ? 1 : 0;
    else if (game.result === 'DRAW') score += 0.5;
  });
  return score;
}

function opponentOf(playerId: string, game: EngineGame) {
  if (!game.blackId) return null;
  if (game.whiteId === playerId) return game.blackId;
  if (game.blackId === playerId) return game.whiteId;
  return null;
}

function standingsOf(players: EnginePlayer[], games: EngineGame[]) {
  const scores = new Map(players.map((player) => [player.id, scoreFor(player.id, games)]));
  const buchholz = new Map<string, number>();
  players.forEach((player) => {
    let sum = 0;
    games.forEach((game) => {
      if (!game.blackId) {
        if (game.whiteId === player.id) sum += scores.get(player.id) ?? 0;
        return;
      }
      const opponent = opponentOf(player.id, game);
      if (opponent) sum += scores.get(opponent) ?? 0;
    });
    buchholz.set(player.id, sum);
  });
  const ordered = [...players].sort((left, right) => {
    if (left.withdrawn !== right.withdrawn) return left.withdrawn ? 1 : -1;
    const scoreDelta = (scores.get(right.id) ?? 0) - (scores.get(left.id) ?? 0);
    if (scoreDelta) return scoreDelta;
    const buchholzDelta = (buchholz.get(right.id) ?? 0) - (buchholz.get(left.id) ?? 0);
    if (buchholzDelta) return buchholzDelta;
    const leftRating = left.rating ?? Number.MIN_SAFE_INTEGER;
    const rightRating = right.rating ?? Number.MIN_SAFE_INTEGER;
    if (rightRating !== leftRating) return rightRating - leftRating;
    const nameDelta = left.name.localeCompare(right.name, undefined, { sensitivity: 'base' });
    if (nameDelta) return nameDelta;
    return left.id.localeCompare(right.id);
  });
  return ordered.map((player, index) => ({
    place: index + 1,
    playerId: player.id,
    name: player.name,
    rating: player.rating,
    score: scores.get(player.id) ?? 0,
    buchholz: buchholz.get(player.id) ?? 0,
    withdrawn: player.withdrawn,
  }));
}

function havePlayed(leftId: string, rightId: string, games: EngineGame[]) {
  return games.some((game) => game.blackId && (
    (game.whiteId === leftId && game.blackId === rightId) || (game.whiteId === rightId && game.blackId === leftId)
  ));
}

function colorBalance(playerId: string, games: EngineGame[]) {
  return games.reduce((balance, game) => {
    if (!game.blackId) return balance;
    if (game.whiteId === playerId) return balance + 1;
    if (game.blackId === playerId) return balance - 1;
    return balance;
  }, 0);
}

function trailingWhite(playerId: string, games: EngineGame[]) {
  const played = games
    .filter((game) => game.blackId && (game.whiteId === playerId || game.blackId === playerId))
    .sort((left, right) => left.round - right.round);
  let streak = 0;
  for (let index = played.length - 1; index >= 0; index -= 1) {
    if (played[index].whiteId !== playerId) break;
    streak += 1;
  }
  return streak;
}

function chooseWhite(left: EnginePlayer, right: EnginePlayer, games: EngineGame[], rank: Map<string, number>) {
  const leftBalance = colorBalance(left.id, games);
  const rightBalance = colorBalance(right.id, games);
  if (leftBalance !== rightBalance) return leftBalance < rightBalance ? left : right;
  return (rank.get(left.id) ?? 0) <= (rank.get(right.id) ?? 0) ? left : right;
}

function colored(left: EnginePlayer, right: EnginePlayer, games: EngineGame[], rank: Map<string, number>): Draft {
  let white = chooseWhite(left, right, games, rank);
  let black = white.id === left.id ? right : left;
  if (trailingWhite(white.id, games) >= 2 && trailingWhite(black.id, games) < 2) {
    const swap = white;
    white = black;
    black = swap;
  }
  return { board: 0, whiteId: white.id, blackId: black.id, bye: false };
}

function colorPenalty(left: EnginePlayer, right: EnginePlayer, games: EngineGame[], rank: Map<string, number>) {
  const leftBalance = colorBalance(left.id, games);
  const rightBalance = colorBalance(right.id, games);
  let penalty = leftBalance !== 0 && rightBalance !== 0 && Math.sign(leftBalance) === Math.sign(rightBalance) ? 1 : 0;
  const white = chooseWhite(left, right, games, rank);
  if (trailingWhite(white.id, games) >= 2) penalty += 2;
  return penalty;
}

function pairFirstRound(pool: EnginePlayer[]): Draft[] {
  const pairings: Draft[] = [];
  const half = Math.floor(pool.length / 2);
  for (let index = 0; index < half; index += 1) {
    const top = pool[index];
    const bottom = pool[half + index];
    const topWhite = index % 2 === 0;
    pairings.push({
      board: 0,
      whiteId: topWhite ? top.id : bottom.id,
      blackId: topWhite ? bottom.id : top.id,
      bye: false,
    });
  }
  return pairings;
}

function search(
  remaining: EnginePlayer[],
  games: EngineGame[],
  scores: Map<string, number>,
  rank: Map<string, number>,
  allowRematch: boolean,
  steps: { count: number }
): Draft[] | null {
  if (!remaining.length) return [];
  steps.count += 1;
  if (steps.count > SEARCH_LIMIT) return null;
  const left = remaining[0];
  const candidates = remaining.slice(1).sort((a, b) => {
    const played = Number(havePlayed(left.id, a.id, games)) - Number(havePlayed(left.id, b.id, games));
    if (played) return played;
    const distance = Math.abs((scores.get(left.id) ?? 0) - (scores.get(a.id) ?? 0)) - Math.abs((scores.get(left.id) ?? 0) - (scores.get(b.id) ?? 0));
    if (distance) return distance;
    const penalty = colorPenalty(left, a, games, rank) - colorPenalty(left, b, games, rank);
    if (penalty) return penalty;
    return (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0);
  });
  for (const right of candidates) {
    if (havePlayed(left.id, right.id, games) && !allowRematch) continue;
    const rest = remaining.filter((player) => player.id !== left.id && player.id !== right.id);
    const tail = search(rest, games, scores, rank, allowRematch, steps);
    if (tail) return [colored(left, right, games, rank), ...tail];
  }
  return null;
}

function greedy(pool: EnginePlayer[], games: EngineGame[], rank: Map<string, number>) {
  const open = [...pool];
  const pairings: Draft[] = [];
  while (open.length) {
    const left = open.shift()!;
    const index = open.findIndex((candidate) => !havePlayed(left.id, candidate.id, games));
    const right = open.splice(index >= 0 ? index : 0, 1)[0];
    pairings.push(colored(left, right, games, rank));
  }
  return pairings;
}

function chooseBye(pool: EnginePlayer[], games: EngineGame[]) {
  const hadBye = new Set(games.filter((game) => !game.blackId).map((game) => game.whiteId));
  for (let index = pool.length - 1; index >= 0; index -= 1) {
    if (!hadBye.has(pool[index].id)) return pool[index];
  }
  return pool[pool.length - 1];
}

function pairRound(roundNumber: number, players: EnginePlayer[], games: EngineGame[]): Draft[] {
  if (roundNumber < 1) throw new Error('Round numbers start at 1.');
  const table = standingsOf(players, games);
  const byId = new Map(players.map((player) => [player.id, player]));
  const rank = new Map<string, number>();
  const pool: EnginePlayer[] = [];
  table.forEach((row) => {
    if (row.withdrawn) return;
    const player = byId.get(row.playerId);
    if (!player) return;
    rank.set(player.id, pool.length);
    pool.push(player);
  });
  if (!pool.length) throw new Error('Add players before starting a round.');
  let bye: Draft | null = null;
  if (pool.length % 2 === 1) {
    const sitting = chooseBye(pool, games);
    pool.splice(pool.indexOf(sitting), 1);
    bye = { board: 0, whiteId: sitting.id, blackId: null, bye: true };
  }
  const scores = new Map(players.map((player) => [player.id, scoreFor(player.id, games)]));
  const paired = roundNumber <= 1
    ? pairFirstRound(pool)
    : (search(pool, games, scores, rank, false, { count: 0 })
      ?? search(pool, games, scores, rank, true, { count: 0 })
      ?? greedy(pool, games, rank));
  const boards = paired.map((pairing, index) => ({ ...pairing, board: index + 1 }));
  if (bye) boards.push({ ...bye, board: boards.length + 1 });
  return boards;
}

function enginePlayers(players: SwissPlayer[]): EnginePlayer[] {
  return players.map((player) => ({
    id: player.id,
    name: playerName(player),
    rating: player.rating,
    withdrawn: player.withdrawn,
  }));
}

function gamesFrom(rounds: SwissRound[]): EngineGame[] {
  const games: EngineGame[] = [];
  rounds.forEach((round) => {
    round.pairings.forEach((pairing) => {
      if (!pairing.result || !pairing.white) return;
      games.push({
        round: round.number,
        whiteId: pairing.white.id,
        blackId: pairing.black?.id ?? null,
        result: pairing.result,
      });
    });
  });
  return games;
}

function project(sectionId: string, stored: StoredSection): SwissState {
  const players = stored.players;
  const rounds = stored.rounds;
  const table = standingsOf(enginePlayers(players), gamesFrom(rounds));
  const currentRoundNumber = rounds.length ? rounds[rounds.length - 1].number : 0;
  const finished = currentRoundNumber > 0 && currentRoundNumber >= stored.totalRounds && rounds[rounds.length - 1].status === 'COMPLETED';
  let status: SwissState['status'] = 'IN_PROGRESS';
  if (finished) status = 'FINISHED';
  else if (!currentRoundNumber) status = 'NOT_STARTED';
  return {
    sectionId,
    totalRounds: stored.totalRounds,
    currentRoundNumber,
    status,
    players,
    rounds,
    standings: table.map((row) => ({ ...row })),
  };
}

function readSection(tournamentId: string, sectionId: string, totalRounds: number): StoredSection {
  const store = readStore();
  const found = store[sectionKey(tournamentId, sectionId)];
  if (found) {
    found.totalRounds = totalRounds || found.totalRounds;
    return found;
  }
  return { totalRounds, nextId: 1, players: [], rounds: [] };
}

function saveSection(tournamentId: string, sectionId: string, stored: StoredSection) {
  const store = readStore();
  store[sectionKey(tournamentId, sectionId)] = stored;
  writeStore(store);
}

function assertCanStart(totalRounds: number, rounds: SwissRound[]) {
  if (totalRounds < 1) throw new Error('Set the number of rounds before starting.');
  if (!rounds.length) return;
  const latest = rounds[rounds.length - 1];
  if (latest.status !== 'COMPLETED') throw new Error('Finish the current round before starting the next one.');
  if (rounds.length >= totalRounds) throw new Error('This section has finished all rounds.');
}

function syncPlayers(stored: StoredSection, entries: SwissEntry[]) {
  const existing = new Map(stored.players.map((player) => [player.entryKey, player]));
  const seen = new Set<string>();
  const next: SwissPlayer[] = [];
  entries.forEach((entry) => {
    const key = entry.entryKey.trim();
    if (!key || seen.has(key)) return;
    if (!entry.firstName.trim() || !entry.lastName.trim()) throw new Error('Each player needs a first and last name.');
    seen.add(key);
    const previous = existing.get(key);
    next.push({
      id: previous?.id ?? String(stored.nextId++),
      entryKey: key,
      firstName: entry.firstName.trim(),
      lastName: entry.lastName.trim(),
      federationId: entry.federationId.trim(),
      rating: entry.rating,
      withdrawn: previous?.withdrawn ?? false,
    });
  });
  stored.players.forEach((player) => {
    if (seen.has(player.entryKey)) return;
    const played = stored.rounds.some((round) => round.pairings.some((pairing) => pairing.white?.id === player.id || pairing.black?.id === player.id));
    if (played) next.push({ ...player, withdrawn: true });
  });
  stored.players = next;
}

export function loadLocalSwiss(tournamentId: string, sectionId: string, totalRounds: number): SwissState {
  const store = readStore();
  const stored = store[sectionKey(tournamentId, sectionId)];
  if (!stored) {
    return {
      sectionId,
      totalRounds,
      currentRoundNumber: 0,
      status: 'NOT_STARTED',
      players: [],
      rounds: [],
      standings: [],
    };
  }
  stored.totalRounds = totalRounds || stored.totalRounds;
  return project(sectionId, stored);
}

export function startLocalRound(tournamentId: string, sectionId: string, totalRounds: number, entries: SwissEntry[]): SwissState {
  const stored = readSection(tournamentId, sectionId, totalRounds);
  assertCanStart(stored.totalRounds, stored.rounds);
  syncPlayers(stored, entries);
  const drafted = pairRound(stored.rounds.length + 1, enginePlayers(stored.players), gamesFrom(stored.rounds));
  const byId = new Map(stored.players.map((player) => [player.id, player]));
  const round: SwissRound = {
    id: String(stored.nextId++),
    number: stored.rounds.length + 1,
    status: 'IN_PROGRESS',
    pairings: drafted.map((pairing) => ({
      id: String(stored.nextId++),
      board: pairing.board,
      white: byId.get(pairing.whiteId) ?? null,
      black: pairing.blackId ? byId.get(pairing.blackId) ?? null : null,
      result: pairing.bye ? 'BYE' : null,
      bye: pairing.bye,
    })),
  };
  stored.rounds.push(round);
  saveSection(tournamentId, sectionId, stored);
  return project(sectionId, stored);
}

export function recordLocalResult(tournamentId: string, sectionId: string, pairingId: string, result: SwissResultCode): SwissState {
  const stored = readSection(tournamentId, sectionId, 0);
  const round = [...stored.rounds].reverse().find((item) => item.pairings.some((pairing) => pairing.id === pairingId));
  const pairing = round?.pairings.find((item) => item.id === pairingId);
  if (!round || !pairing) throw new Error('Pairing not found.');
  const later = stored.rounds.some((item) => item.number > round.number);
  if (pairing.bye) throw new Error('A bye already has a result.');
  if (later) throw new Error('Results are locked because the next round has started.');
  if (round.status !== 'IN_PROGRESS' && round.status !== 'COMPLETED') throw new Error('This round is not ready for results.');
  if (result === 'BYE') throw new Error('Choose a result.');
  pairing.result = result;
  saveSection(tournamentId, sectionId, stored);
  return project(sectionId, stored);
}

export function completeLocalRound(tournamentId: string, sectionId: string, roundNumber: number): SwissState {
  const stored = readSection(tournamentId, sectionId, 0);
  const round = stored.rounds.find((item) => item.number === roundNumber);
  if (!round) throw new Error('Round not found.');
  if (round.status !== 'IN_PROGRESS') throw new Error('This round is already complete.');
  if (round.pairings.some((pairing) => !pairing.result)) throw new Error('Enter a result for every pairing before completing the round.');
  round.status = 'COMPLETED';
  saveSection(tournamentId, sectionId, stored);
  return project(sectionId, stored);
}

export function setLocalWithdrawn(tournamentId: string, sectionId: string, playerId: string, withdrawn: boolean): SwissState {
  const stored = readSection(tournamentId, sectionId, 0);
  if (stored.rounds.some((round) => round.status === 'IN_PROGRESS')) {
    throw new Error('Finish the current round before withdrawing a player.');
  }
  const player = stored.players.find((item) => item.id === playerId);
  if (!player) throw new Error('Player not found.');
  player.withdrawn = withdrawn;
  saveSection(tournamentId, sectionId, stored);
  return project(sectionId, stored);
}

export function formatSwissScore(score: number) {
  const whole = Math.floor(score + 1e-9);
  const half = Math.abs(score - whole - 0.5) < 1e-9;
  if (Math.abs(score) < 1e-9) return '0';
  if (!half && Math.abs(score - whole) < 1e-9) return String(whole);
  if (half && whole === 0) return '½';
  if (half) return `${whole}½`;
  return String(score);
}
