const HASH_ITERATIONS = 100_000;
const ABSOLUTE_MAX_PLAYERS = 180;
const MAX_STATE_BYTES = 1_800_000;
const ENCODER = new TextEncoder();
const SESSION_AGES = { player: 36 * 60 * 60, staff: 12 * 60 * 60, screen: 24 * 60 * 60 };
const COOKIE_NAMES = { player: 'santa_player', staff: 'santa_staff', screen: 'santa_screen' };
const AVATARS = ['elf-1', 'elf-2', 'elf-3', 'elf-4', 'elf-5', 'elf-6', 'elf-7', 'elf-8'];
const CAUGHT_QUIPS = [
  'Sucks to suck — better luck next year!', 'Caught in 4K! Better luck next year.',
  'Cover completely blown! Sucks to suck — better luck next year.', 'Santa saw that one coming. Better luck next year!',
  'Busted! Better luck next Christmas.',
];
const OUT_OF_LIVES_QUIPS = [
  'Two strikes, you’re out — better luck next year!', 'Too many wild guesses! Sucks to suck — better luck next year.',
  'Out of lives! Better luck next Christmas.',
];
const DEMO_PIN = '2468';
const DEMO_PLAYERS = ['Jordan', 'Taylor', 'Alex', 'Maya', 'Chris'];
const DEMO_MISSIONS = [
  ['Christmas Carol Challenge', 'Convince a different person to sing a line from a holiday song.', 3],
  ['Secret High-Five', 'Get a different person to give you a high-five.', 5],
  ['Wish List Intercept', 'Ask a different person what they want for Christmas.', 4],
  ['Picture Perfect', 'Take a selfie with a different guest who agrees to be in it.', 2],
  ['Ugly Sweater Surveillance', 'Ask a different guest to describe their ideal ugly Christmas sweater.', 3],
  ['Operation Snow Day', 'Ask a different guest to name something they would do on a snow day.', 3],
];
const EVENT_MISSIONS = [
  ['Afrobeats Encore', 'Get someone to sing at least 10 seconds of a Davido or Sean Paul song (or any African or Caribbean song of your choice) without playing it for them.', 1],
  ['Jollof Diplomacy', 'Get someone to passionately defend their country’s jollof or rice and peas without mentioning either dish yourself.', 1],
  ['Dinner Serenade', 'Convince someone to serenade their plate of food using a Burna Boy or Popcaan song (or any African or Caribbean song of your choice).', 1],
  ['Dance Lesson', 'Get two people to teach you an African or Caribbean dance move and perform it alongside you.', 2],
  ['Santa’s Tab', 'Get someone to translate “Santa owes me money” into an African or Caribbean language or dialect.', 1],
  ['Holiday Remix', 'Convince someone to improvise a Christmas remix of any African or Caribbean song.', 1],
  ['Beverage Debate', 'Start a heated debate about whether zobo/sorrel or Chapman is better, involving at least three other people.', 1],
  ['Album Cover Shoot', 'Convince three people to pose with you as if you’re shooting an Afrobeats, soca, or dancehall album cover.', 1],
  ['Goodbye, Plantain', 'Get someone to deliver an emotional farewell to their last piece of plantain before eating it.', 1],
  ['GOAT Debate', 'Get two people to passionately argue over who the greatest African or Caribbean artist of all time is.', 1],
  ['UNO: Voluntary Draw', 'UNO: Convince someone to voluntarily draw three cards despite having a playable card.', 1],
  ['UNO: House Rule Hoax', 'UNO: Convince someone that a completely made-up UNO rule exists and get them to defend it to another player.', 1],
  ['UNO: Sincere Apology', 'UNO: Get someone to sincerely apologize to another player before playing a +2 or +4 card.', 1],
  ['UNO: Crowd Chant', 'UNO: Get at least three players to chant your name before you draw a card.', 1],
  ['Board Game Seat Swap', 'Any board game: Convince two players to swap seats in the middle of a game without switching their cards or pieces.', 1],
  ['Codenames: Sabotage', 'Codenames: Convince your team to guess an incorrect word on three consecutive turns.', 3],
  ['Monopoly: Payment Plan', 'Monopoly: Convince another player to let you pay your rent in installments.', 1],
  ['Mancala: Pet Stone', 'Mancala: Give one of the stones a name and get your opponent to refer to it by that name at least twice.', 2],
  ['Dominoes: Play-by-Play', 'Dominoes: Get another player to announce their moves like a professional sports commentator for three consecutive turns.', 3],
  ['CAH: Standing Ovation', 'Cards Against Humanity: Get at least three different people to stand up while reading their answers.', 3],
  ['Mystery Applause', 'Start a round of applause, whether sarcastic or genuine, and get at least four people to join without explaining why.', 1],
  ['The Last Serving', 'Convince someone to give you some of their food AFTER that particular food has run out at the serving station.', 1],
  ['Christmas Choir', 'Get at least three people to join you in singing a Christmas song.', 1],
  ['Scrooge Trap', 'Get three people to say “Bah, Humbug!” without saying the phrase yourself.', 3],
  ['VIP Escort', 'Get someone to act as your personal bodyguard and escort you across the room.', 1],
  ['Fishing for Compliments', 'Get three different people to compliment something you’re wearing without directly asking for a compliment.', 3],
  ['Fake Fun Fact', 'Make up a ridiculous fun fact, convince someone it’s real, and get them to tell another person.', 1],
  ['Mistletoe Drop', 'Seamlessly weave the word “mistletoe” into three separate conversations within 10 minutes without getting called out.', 3],
  ['Undeserved Praise', 'Get someone to clap for you or congratulate you for accomplishing something ridiculously unimpressive, such as finishing your drink or successfully opening a door.', 1],
  ['Food Photoshoot', 'Convince someone to take a picture of you posing with your food and get them to retake it at least twice because you’re dissatisfied with how you look.', 2],
  ['Top Five Food Ranking', 'Convince someone to rank the top five African or Caribbean countries based on food alone, and get at least one other person to challenge their ranking.', 1],
  ['Starstruck Reenactment', 'Get someone to perform a dramatic reenactment of how they would react if their favorite African or Caribbean artist walked into the room.', 1],
  ['Dance-Off Judges', 'Get two people to teach you competing versions of the same African or Caribbean dance move, then make them judge whose version is better.', 1],
  ['Fake Award Speech', 'Convince someone to give a formal acceptance speech for an award you just made up and presented to them.', 1],
  ['Michelin Food Critic', 'Get someone to describe their favorite African or Caribbean dish as if they were a Michelin-star restaurant critic.', 1],
  ['Best Christmas Party Debate', 'Start a conversation about which African or Caribbean country would throw the best Christmas party and get at least four people involved.', 1],
  ['New Nickname', 'Get someone to give you a new nickname and convince at least two other people to call you by it for the rest of the night.', 2],
  ['Celebrity Introduction', 'Get someone to introduce you to another person as if you’re a celebrity they’ve been dying to meet.', 1],
  ['Christmas Interview', 'Convince someone to let you conduct a fake interview with them about their Christmas plans, complete with at least three serious questions.', 3],
  ['Mundane Toast', 'Get someone to toast to something incredibly mundane, such as the existence of forks or the invention of socks.', 1],
  ['Unnecessary Announcement', 'Get someone to make a formal public announcement about something completely unnecessary, such as the fact that you’ve finished your drink.', 1],
  ['The Musical Detective', 'Get someone to hum a song, then convince a second person to identify it without giving them any hints.', 1],
];

class ApiError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

function fail(status, message) { throw new ApiError(status, message); }
function date(time = Date.now()) { return new Date(time).toISOString(); }
function id() { return crypto.randomUUID(); }
function randomIndex(length) {
  return crypto.getRandomValues(new Uint32Array(1))[0] % length;
}
function hex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
function unhex(value) {
  return Uint8Array.from(value.match(/../g) ?? [], byte => parseInt(byte, 16));
}
async function digest(value) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', ENCODER.encode(value))));
}
function equal(a, b) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let position = 0; position < a.length; position += 1) {
    difference |= a.charCodeAt(position) ^ b.charCodeAt(position);
  }
  return difference === 0;
}
async function pinHash(pin, pepper, salt = hex(crypto.getRandomValues(new Uint8Array(16)))) {
  const buffer = ENCODER.encode(`${pin}\0${pepper ?? ''}`);
  const key = await crypto.subtle.importKey('raw', buffer, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: HASH_ITERATIONS }, key, 256);
  return { salt, hash: hex(new Uint8Array(bits)) };
}

function newTimer(settings) {
  const durationSec = settings?.durationSec ?? 1800;
  return { enabled: settings?.enabled ?? true, durationSec, remainingMs: durationSec * 1000, running: false, endsAt: null, manuallyPaused: false };
}
function ensureTimer(round) {
  return round.timer ??= newTimer();
}
function remainingTime(timer, now) {
  return Math.max(0, timer.running && timer.endsAt !== null ? timer.endsAt - now : timer.remainingMs);
}
function freezeTimer(timer, now) {
  timer.remainingMs = remainingTime(timer, now);
  timer.running = false;
  timer.endsAt = null;
}
function startTimer(timer, now) {
  timer.running = true;
  timer.endsAt = now + timer.remainingMs;
  timer.manuallyPaused = false;
}
function timerView(round, now) {
  const timer = ensureTimer(round);
  const remainingMs = remainingTime(timer, now);
  return {
    enabled: Boolean(timer.enabled), durationSec: timer.durationSec, running: Boolean(timer.running), remainingMs,
    endsAt: timer.running && timer.endsAt !== null ? date(timer.endsAt) : null, expired: Boolean(timer.enabled && !remainingMs),
  };
}
function controlTimer(round, input, now) {
  const timer = ensureTimer(round);
  switch (input.op) {
    case 'configure':
      timer.enabled = boolean(input.enabled, 'timer availability');
      if (input.durationSec !== undefined) timer.durationSec = int(input.durationSec, 'timer seconds', 60, 14400);
      if (!timer.enabled && timer.running) freezeTimer(timer, now);
      if (round.phase === 'lobby') {
        timer.remainingMs = timer.durationSec * 1000;
        if (timer.running) startTimer(timer, now);
      }
      if (timer.enabled && round.phase === 'live' && !timer.running) {
        if (timer.remainingMs <= 0) timer.remainingMs = timer.durationSec * 1000;
        startTimer(timer, now);
      }
      break;
    case 'adjust': {
      const delta = int(input.deltaSec, 'adjustment seconds', -7200, 7200);
      if (!delta) fail(400, 'Choose a nonzero adjustment.');
      timer.remainingMs = Math.min(14400000, Math.max(0, remainingTime(timer, now) + delta * 1000));
      if (timer.running) {
        timer.endsAt = now + timer.remainingMs;
        if (!timer.remainingMs) freezeTimer(timer, now);
      }
      break;
    }
    case 'pause':
      if (timer.running) {
        freezeTimer(timer, now);
        timer.manuallyPaused = true;
      }
      break;
    case 'resume':
      if (!timer.enabled || round.phase === 'ended') fail(409, 'The timer cannot resume.');
      if (remainingTime(timer, now) <= 0) fail(409, 'Add time or reset the timer before resuming.');
      if (!timer.running) startTimer(timer, now);
      break;
    case 'reset':
      timer.remainingMs = timer.durationSec * 1000;
      if (timer.running) timer.endsAt = now + timer.remainingMs;
      break;
    default:
      fail(400, 'Choose a timer operation.');
  }
  return { detail: input.op };
}

function newRound(settings, now) {
  return {
    id: id(), phase: 'lobby', createdAt: date(now), startedAt: null, endedAt: null,
    lateJoin: settings?.lateJoin ?? true, delay: settings?.delay ?? 5, duration: settings?.duration ?? 12,
    uniqueMissions: settings?.uniqueMissions ?? false,
    timer: newTimer(settings?.timer), pauseOnCatch: settings?.pauseOnCatch ?? true, pausedByAlert: false, finale: null,
    states: {}, reports: [], events: [], results: null, finaleEnabled: false,
  };
}
function initialState() {
  return { round: newRound(null, Date.now()), players: {}, missions: {}, sessions: {}, audit: [], history: [] };
}

async function readState(db) {
  const select = () => db.prepare('SELECT version, payload FROM game_state WHERE id = 1').first();
  let row = await select();
  if (!row) {
    await db.prepare('INSERT OR IGNORE INTO game_state (id, version, payload) VALUES (1, 0, ?)')
      .bind(JSON.stringify(initialState())).run();
    row = await select();
  }
  if (!row) fail(503, 'The game is waking up. Please try again.');
  return { state: JSON.parse(row.payload), version: Number(row.version) };
}

function unchanged(value = { ok: true }) { return { unchanged: true, value }; }

async function change(db, update) {
  // A verdict, life change, report cancellation, and projector cue commit together.
  // A fresh read is required every time another request has changed the record.
  for (let attempt = 0; attempt < 14; attempt += 1) {
    const { state, version } = await readState(db);
    const now = Date.now();
    const result = update(state, now);
    if (result?.unchanged) return result.value;
    const payload = JSON.stringify(state);
    if (payload.length > 450_000 && ENCODER.encode(payload).length > MAX_STATE_BYTES) {
      fail(409, 'This round has reached its storage limit. Ask an organizer to open a new round.');
    }
    const commit = await db.prepare('UPDATE game_state SET version = version + 1, payload = ? WHERE id = 1 AND version = ?')
      .bind(payload, version).run();
    if (commit.meta.changes === 1) return result ?? { ok: true };
    if (attempt >= 3) await new Promise(resolve => setTimeout(resolve, 10 + randomIndex(25)));
  }
  fail(503, 'Many agents are checking in. Please try again.');
}

async function rateLimit(db, key, max, windowMs) {
  const now = Date.now();
  const record = await db.prepare(`INSERT INTO game_limits (key, attempts, window_end) VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET
      attempts = CASE WHEN game_limits.window_end <= ? THEN 1 ELSE MIN(game_limits.attempts + 1, ?) END,
      window_end = CASE WHEN game_limits.window_end <= ? THEN excluded.window_end ELSE game_limits.window_end END
    RETURNING attempts, window_end`)
    .bind(await digest(key), now + windowMs, now, max + 1, now).first();
  if (record.attempts > max) {
    const retry = Math.max(1, Math.ceil((record.window_end - now) / 1000));
    throw new ApiError(429, 'Too many attempts. Please wait a few minutes and try again.', { 'Retry-After': String(retry) });
  }
  if (randomIndex(40) === 0) {
    await db.prepare('DELETE FROM game_limits WHERE key IN (SELECT key FROM game_limits WHERE window_end < ? LIMIT 24)').bind(now).run();
  }
}

function network(request) {
  return request.headers.get('CF-Connecting-IP') ?? 'local';
}

function json(payload, status = 200, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
  });
}

async function body(request) {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
    fail(415, 'Send this request as JSON.');
  }
  const stream = request.body?.getReader();
  if (!stream) fail(400, 'The request is empty.');
  const decoder = new TextDecoder();
  let source = '';
  let total = 0;
  for (;;) {
    const { done, value } = await stream.read();
    if (done) break;
    total += value.length;
    if (total > 12_000) {
      await stream.cancel();
      fail(413, 'The request is too large.');
    }
    source += decoder.decode(value, { stream: true });
  }
  source += decoder.decode();
  let result;
  try { result = JSON.parse(source); } catch { fail(400, 'The request could not be read.'); }
  if (!result || typeof result !== 'object' || Array.isArray(result)) fail(400, 'The request could not be read.');
  return result;
}

function requireSameOrigin(request, url) {
  const origin = request.headers.get('Origin');
  if ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    fail(403, 'Open the game directly to continue.');
  }
}

function cookie(request, role, token = '', maxAge = 0) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE_NAMES[role]}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
}

async function readSessionKey(request, role) {
  const prefix = `${COOKIE_NAMES[role]}=`;
  const token = request.headers.get('Cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(prefix))?.slice(prefix.length);
  return token && /^[a-f0-9]{64}$/.test(token) ? digest(token) : null;
}

async function newSessionKey() {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  return { token, key: await digest(token) };
}

function session(state, key, role, now, required = true) {
  const current = key && state.sessions[key];
  if (current?.role === role && current.expires > now && (role !== 'player' || state.players[current.playerId])) {
    return current;
  }
  if (required) fail(401, 'Sign in to continue.');
  return null;
}

function storeSession(state, sessionKey, role, now, playerId = null) {
  for (const [key, active] of Object.entries(state.sessions)) {
    if (active.expires <= now) delete state.sessions[key];
  }
  const sameAccount = Object.entries(state.sessions)
    .filter(([, active]) => active.role === role && active.playerId === playerId)
    .sort(([, a], [, b]) => b.expires - a.expires);
  for (const [key] of sameAccount.slice(role === 'player' ? 2 : 7)) delete state.sessions[key];
  state.sessions[sessionKey] = { role, playerId, expires: now + SESSION_AGES[role] * 1000 };
}

function revokePlayerSessions(state, playerId) {
  for (const [key, active] of Object.entries(state.sessions)) {
    if (active.playerId === playerId) delete state.sessions[key];
  }
}

function text(value, label, min, max) {
  if (typeof value !== 'string') fail(400, `Enter ${label}.`);
  const cleaned = value.normalize('NFKC').trim().replace(/\s+/gu, ' ');
  const length = [...cleaned].length;
  if (length < min || length > max || /[\p{Cc}\p{Cf}]/u.test(cleaned)) {
    fail(400, `Use ${min}–${max} characters for ${label}.`);
  }
  return cleaned;
}

function playerName(value) { return text(value, 'the player name', 2, 35); }
function normalized(name) { return name.toLowerCase(); }
function pinCode(value) {
  if (typeof value !== 'string' || !/^\d{4}$/.test(value)) fail(400, 'Use a 4-digit PIN.');
  return value;
}
function int(value, label, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) fail(400, `Set ${label} between ${min} and ${max}.`);
  return value;
}
function boolean(value, label) {
  if (typeof value !== 'boolean') fail(400, `Choose a value for ${label}.`);
  return value;
}
function entityId(value) {
  if (typeof value !== 'string' || !/^[a-z\d]{8}-[a-z\d]{4}-[a-z\d]{4}-[a-z\d]{4}-[a-z\d]{12}$/i.test(value)) {
    fail(400, 'Choose a valid record.');
  }
  return value;
}
function requestId(value) {
  if (typeof value !== 'string' || !/^[\w-]{8,100}$/.test(value)) fail(400, 'Retry this action from the game screen.');
  return value;
}

function activePlayers(state) { return Object.values(state.players).filter(player => !player.removedAt); }
function hasName(state, name, exceptId) {
  return activePlayers(state).some(player => player.id !== exceptId && player.normalizedName === normalized(name));
}
function getPlayer(state, playerId) {
  const player = state.players[entityId(playerId)];
  if (!player || player.removedAt) fail(404, 'This player is no longer registered.');
  return player;
}
function getMission(state, missionId) {
  const mission = state.missions[entityId(missionId)];
  if (!mission) fail(404, 'This mission is unavailable.');
  return mission;
}
function lifeStatus(playerState) { return playerState.lives > 0 ? 'alive' : 'eliminated'; }
function completed(playerState) { return Boolean(playerState.mission && playerState.progress >= playerState.mission.target); }
function missionSnapshot({ id: missionId, catalogId, revisionId, title, description, target }) {
  return { id: revisionId ?? missionId, catalogId: catalogId ?? missionId, title, description, target };
}
function catalogId(mission) { return mission?.catalogId ?? mission?.id; }
function emptyPlayerState() {
  return { lives: 2, progress: 0, mission: null, completedAt: null, eliminatedAt: null, progressRequests: [] };
}

function playerAvatar(player) { return player?.avatar || 'elf-1'; }
function pickAvatar(state) {
  const counts = new Map(AVATARS.map(avatar => [avatar, 0]));
  for (const player of activePlayers(state)) {
    const avatar = playerAvatar(player);
    if (counts.has(avatar)) counts.set(avatar, counts.get(avatar) + 1);
  }
  const minimum = Math.min(...counts.values());
  const choices = AVATARS.filter(avatar => counts.get(avatar) === minimum);
  return choices[randomIndex(choices.length)];
}
function addPlayer(state, name, credential, now) {
  if (activePlayers(state).length >= ABSOLUTE_MAX_PLAYERS) fail(409, 'This round has reached its player limit.');
  if (hasName(state, name)) fail(409, 'That name is already registered. Try a nickname or add an initial.');
  const player = { id: id(), name, avatar: pickAvatar(state), normalizedName: normalized(name), credential, createdAt: date(now), lastActive: date(now), tutorialDone: false };
  state.players[player.id] = player;
  state.round.states[player.id] = emptyPlayerState();
  return player;
}

function playerRound(state, playerId) {
  const entry = state.round.states[playerId];
  if (!entry) fail(404, 'This player is not part of the current round.');
  return entry;
}
function ensureCurrentRound(state, input) {
  if (input.roundId && input.roundId !== state.round.id) fail(409, 'A new round has started. Refresh your game screen.');
}
function requirePlayable(state, playerId, input) {
  ensureCurrentRound(state, input);
  if (state.round.phase !== 'live') fail(409, 'Gameplay is only available while the round is live.');
  const entry = playerRound(state, playerId);
  if (entry.lives <= 0) fail(409, 'Eliminated agents cannot take gameplay actions.');
  return entry;
}
function assignable(state) { return Object.values(state.missions).filter(mission => mission.active); }
function missionAssignmentCounts(state, excludePlayerId) {
  const counts = new Map();
  for (const [playerId, entry] of Object.entries(state.round.states)) {
    const missionId = catalogId(entry.mission);
    if (missionId && playerId !== excludePlayerId && state.players[playerId] && !state.players[playerId].removedAt) {
      counts.set(missionId, (counts.get(missionId) ?? 0) + 1);
    }
  }
  return counts;
}
function randomMission(state, previousId, excludePlayerId, allowReuse = !state.round.uniqueMissions) {
  const counts = missionAssignmentCounts(state, excludePlayerId);
  let candidates = assignable(state).filter(mission => allowReuse || !counts.has(mission.id));
  if (!candidates.length) return null;
  if (candidates.length > 1 && previousId) candidates = candidates.filter(mission => mission.id !== previousId);
  const fewest = Math.min(...candidates.map(mission => counts.get(mission.id) ?? 0));
  const balanced = candidates.filter(mission => (counts.get(mission.id) ?? 0) === fewest);
  return balanced[randomIndex(balanced.length)];
}
function setMission(entry, mission) {
  entry.mission = mission ? missionSnapshot(mission) : null;
  entry.progress = 0;
  entry.completedAt = null;
}
function assignUnassigned(state) {
  const waiting = activePlayers(state).filter(player => {
    const entry = playerRound(state, player.id);
    return entry.lives > 0 && !entry.mission;
  });
  let assigned = 0;
  while (waiting.length) {
    const [player] = waiting.splice(randomIndex(waiting.length), 1);
    const mission = randomMission(state, player.previousMissionId, player.id);
    if (!mission) break;
    setMission(playerRound(state, player.id), mission);
    assigned += 1;
  }
  return assigned;
}

function setProgress(entry, value, now) {
  entry.progress = value;
  entry.completedAt = completed(entry) ? entry.completedAt ?? date(now) : null;
}
function recordAudit(state, action, detail, now, administrator = 'event-staff') {
  state.audit.unshift({ id: id(), roundId: state.round.id, administrator, action, detail, createdAt: date(now) });
  if (state.audit.length > 160) state.audit.length = 160;
}
function cancelReports(state, playerId, reason, now, targetOnly = false) {
  for (const report of state.round.reports) {
    if (report.status === 'pending' && (report.targetId === playerId || (!targetOnly && report.reporterId === playerId))) {
      Object.assign(report, { status: 'cancelled', reason, reviewedAt: date(now) });
    }
  }
}

function eventStatus(event, now) {
  if (event.cancelledAt) return 'cancelled';
  if (event.startAt > now) return 'queued';
  if (event.endAt > now) return 'showing';
  return 'delivered';
}
function queueEvent(state, type, payload, now, { delay = 0, duration = state.round.duration } = {}) {
  const round = state.round;
  if (round.events.length >= 200) {
    const index = round.events.findIndex(event => ['cancelled', 'delivered'].includes(eventStatus(event, now)));
    if (index < 0) fail(409, 'The projector queue is full. Let some announcements finish first.');
    round.events.splice(index, 1);
  }
  const freeAt = round.events.reduce((time, event) => event.cancelledAt ? time : Math.max(time, event.endAt), now);
  const startAt = Math.max(now + delay * 1000, freeAt > now ? freeAt + 400 : now);
  const event = { id: id(), type, ...payload, createdAt: now, startAt, endAt: startAt + duration * 1000 };
  round.events.push(event);
  return event;
}
function eventView(event, now, details = true) {
  const schedule = { id: event.id, type: event.type, createdAt: date(event.createdAt), startAt: date(event.startAt), endAt: date(event.endAt), status: eventStatus(event, now) };
  if (!details) return schedule;
  return {
    ...schedule,
    avatar: event.avatar ?? null, quip: event.quip ?? null, title: event.title ?? null,
    message: event.message ?? null, name: event.name ?? null,
    mission: event.mission ?? null, missionTitle: event.missionTitle ?? null,
    accusation: event.accusation ?? null,
  };
}
function isAlert(event) { return event.type === 'compromised' || event.type === 'eliminated'; }
function setLives(state, player, entry, lives, now, revealMission = false, reason = '', details = {}) {
  const wasAlive = entry.lives > 0;
  entry.lives = lives;
  if (lives > 0) {
    entry.eliminatedAt = null;
    return;
  }
  if (!wasAlive) return;
  entry.eliminatedAt = date(now);
  cancelReports(state, player.id, 'An involved agent is no longer active.', now);
  if (!['live', 'paused'].includes(state.round.phase)) return;
  const quips = revealMission ? CAUGHT_QUIPS : OUT_OF_LIVES_QUIPS;
  const quip = quips[state.round.events.filter(isAlert).length % quips.length];
  queueEvent(state, revealMission ? 'compromised' : 'eliminated', {
    title: revealMission ? 'Mission alert' : 'Agent eliminated',
    name: player.name, avatar: playerAvatar(player), quip,
    message: reason || quip,
    mission: revealMission ? entry.mission?.description ?? null : null,
    missionTitle: revealMission ? entry.mission?.title ?? null : null,
    accusation: revealMission ? details.accusation ?? null : null,
  }, now, { delay: state.round.delay });
}

function finalResults(state, now) {
  const participants = activePlayers(state).map(player => {
    const entry = playerRound(state, player.id);
    const reports = state.round.reports.filter(report => report.reporterId === player.id);
    const elapsedMs = entry.completedAt && state.round.startedAt
      ? Math.max(0, Date.parse(entry.completedAt) - Date.parse(state.round.startedAt)) : null;
    return {
      avatar: playerAvatar(player), elapsedMs, missionTitle: entry.mission?.title ?? null,
      approvedReports: reports.filter(report => report.status === 'approved').length,
      rejectedReports: reports.filter(report => report.status === 'rejected').length,
      id: player.id, name: player.name, status: lifeStatus(entry), lives: entry.lives, completed: completed(entry),
      mission: entry.mission?.description ?? null, progress: entry.progress, target: entry.mission?.target ?? null,
      completedAt: entry.completedAt,
    };
  });
  const winners = participants.filter(player => player.status === 'alive' && player.completed)
    .map(({ id, name, avatar, mission, missionTitle, target, completedAt, elapsedMs }) =>
      ({ id, name, avatar, mission, missionTitle, target, completedAt, elapsedMs }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const fastest = participants.filter(p => p.completed && p.completedAt).sort((a, b) =>
    Date.parse(a.completedAt) - Date.parse(b.completedAt) ||
    Number(b.status === 'alive') - Number(a.status === 'alive') || a.name.localeCompare(b.name))[0];
  let fastestCompletion = null;
  if (fastest) {
    const { id, name, avatar, mission, missionTitle, completedAt, elapsedMs, status } = fastest;
    fastestCompletion = { id, name, avatar, mission, missionTitle, completedAt, elapsedMs, status };
  }
  const count = Math.max(0, ...participants.map(player => player.approvedReports));
  const bestDetective = count ? {
    count, winners: participants.filter(p => p.approvedReports === count)
      .sort((a, b) => a.rejectedReports - b.rejectedReports || a.name.localeCompare(b.name))
      .map(({ id, name, avatar, approvedReports, rejectedReports, status }) =>
        ({ id, name, avatar, approved: approvedReports, rejected: rejectedReports, status })),
  } : null;
  return {
    roundId: state.round.id, endedAt: state.round.endedAt ?? date(now), players: participants.length,
    survivors: participants.filter(player => player.status === 'alive').length,
    completed: participants.filter(player => player.completed).length,
    winners, awards: { fastestCompletion, bestDetective }, participants,
  };
}
function publicResults(results) {
  if (!results) return null;
  const { participants, ...projection } = results;
  return projection;
}

function sharedRound(round, now) {
  return {
    id: round.id, phase: round.phase, timer: timerView(round, now),
    pauseOnCatch: Boolean(round.pauseOnCatch), pausedByAlert: Boolean(round.pausedByAlert),
  };
}
function staffRound(round, now) {
  const { lateJoin, uniqueMissions = false, delay, duration, createdAt, startedAt, endedAt } = round;
  return { ...sharedRound(round, now), lateJoin, uniqueMissions, delay, duration, createdAt, startedAt, endedAt };
}
function playerView(player, playerState) {
  return {
    id: player.id, name: player.name, avatar: playerAvatar(player), lives: playerState.lives, status: lifeStatus(playerState),
    progress: playerState.progress, mission: playerState.mission, tutorialDone: player.tutorialDone,
    createdAt: player.createdAt, lastActive: player.lastActive,
    completedAt: playerState.completedAt, eliminatedAt: playerState.eliminatedAt,
  };
}
function ownReport(report) {
  return {
    id: report.id, targetName: report.targetName, status: report.status, createdAt: report.createdAt, reason: report.reason ?? null,
    ...(report.guessText !== undefined ? { guessText: report.guessText } : { guessedTitle: report.guess.title }),
  };
}
function staffReport(report) {
  return {
    ...ownReport(report), reporterId: report.reporterId, targetId: report.targetId, reporterName: report.reporterName,
    actualTitle: report.actual.title, actualDescription: report.actual.description, actualTarget: report.actual.target,
    ...(report.guess ? {
      guessedDescription: report.guess.description, guessedTarget: report.guess.target, match: report.guess.id === report.actual.id,
    } : {}),
    reviewedAt: report.reviewedAt ?? null, reviewedBy: report.reviewedBy ?? null,
  };
}

function staffView(state, revision, env, now) {
  return {
    round: staffRound(state.round, now), finale: state.round.finale ?? null, revision, demoAllowed: env.ALLOW_DEMO === 'true', serverTime: date(now),
    players: activePlayers(state).map(player => playerView(player, playerRound(state, player.id))),
    missions: Object.values(state.missions).map(mission => ({
      ...mission, assigned: activePlayers(state).filter(player => catalogId(state.round.states[player.id]?.mission) === mission.id).length,
    })),
    reports: state.round.reports.map(staffReport).reverse(),
    events: state.round.events.map(event => eventView(event, now)).reverse(),
    audit: state.audit,
    results: state.round.results,
    history: state.history.map(({ totals, ...summary }) => ({ ...summary, results: publicResults(totals) })),
  };
}

function screenView(state, revision, now) {
  const { round } = state;
  const pending = round.events.find(event => !event.cancelledAt && event.endAt > now);
  const event = pending ? eventView(pending, now, pending.startAt <= now) : null;
  const blockingAlert = round.events.some(entry => isAlert(entry) && !entry.cancelledAt && entry.endAt > now);
  const finale = round.phase === 'ended' && round.finaleEnabled && round.results && !blockingAlert && round.finale;
  const { players, survivors, completed } = round.results ?? {};
  const roster = round.phase === 'lobby'
    ? activePlayers(state)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.name.localeCompare(b.name))
      .map(player => ({ id: player.id, name: player.name, avatar: playerAvatar(player) }))
    : [];
  return {
    round: sharedRound(round, now), event, roster,
    finale: finale ? { ...finale, roundSummary: { players, survivors, completed } } : null,
    results: finale && finale.stage !== 'ended' ? publicResults(round.results) : null,
    serverTime: date(now), revision,
  };
}

function playerSnapshot(state, playerKey, revision, now) {
  const { round } = state;
  const current = session(state, playerKey, 'player', now, false);
  const player = current && state.players[current.playerId];
  const alert = round.events.find(event => isAlert(event) && eventStatus(event, now) === 'showing');
  const revealed = Boolean(round.phase === 'ended' && round.finale && round.finale.stage !== 'ended');
  return {
    round: { ...sharedRound(round, now), lateJoin: round.lateJoin, finaleStage: round.finale?.stage ?? null }, revision,
    alert: alert ? { id: alert.id, type: alert.type, endAt: date(alert.endAt) } : null, revealed,
    me: player ? playerView(player, playerRound(state, player.id)) : null,
    reports: player ? round.reports.filter(report => report.reporterId === player.id).map(ownReport).reverse() : [],
    winner: Boolean(revealed && player && round.results?.winners.some(winner => winner.id === player.id)),
  };
}

export const MIN_ROLE_PASSWORD_LENGTH = 4;

function checkStaffPassword(env, role) {
  const password = role === 'staff' ? env.ADMIN_PASSWORD : env.PRESENTATION_PASSWORD;
  if (typeof password !== 'string' || password.length < MIN_ROLE_PASSWORD_LENGTH) {
    fail(503, role === 'staff' ? 'An organizer must configure staff access.' : 'An organizer must configure projector access.');
  }
  return password;
}

function checkPinPepper(env) {
  if (typeof env.PIN_PEPPER !== 'string' || env.PIN_PEPPER.length < 24) {
    fail(503, 'An organizer must configure private PIN storage.');
  }
  return env.PIN_PEPPER;
}

async function loginRole(request, db, env, role, input) {
  const passphrase = checkStaffPassword(env, role);
  await rateLimit(db, `${role}-login:${network(request)}`, 12, 300_000);
  if (typeof input.password !== 'string' || !input.password || input.password.length > 512) {
    fail(400, 'Enter the access passphrase.');
  }
  const [provided, expected] = await Promise.all([digest(input.password), digest(passphrase)]);
  if (!equal(provided, expected)) fail(401, 'That passphrase did not match.');
  const { token, key } = await newSessionKey();
  const oldKey = await readSessionKey(request, role);
  await change(db, (state, now) => {
    if (oldKey) delete state.sessions[oldKey];
    storeSession(state, key, role, now);
  });
  return json({ ok: true }, 200, { 'Set-Cookie': cookie(request, role, token, SESSION_AGES[role]) });
}

async function logout(request, db, role) {
  const key = await readSessionKey(request, role);
  if (key) {
    await change(db, state => {
      if (!state.sessions[key]) return unchanged();
      delete state.sessions[key];
    });
  }
  return json({ ok: true }, 200, { 'Set-Cookie': cookie(request, role) });
}

async function register(request, db, env, input) {
  const pepper = checkPinPepper(env);
  const name = playerName(input.name);
  const pin = pinCode(input.pin);
  await rateLimit(db, `register:${network(request)}`, 120, 300_000);
  const { state: current } = await readState(db);
  ensureRegistrationOpen(current);
  if (hasName(current, name)) fail(409, 'That name is already registered. Try a nickname or add an initial.');
  const [credential, { token, key }, oldKey] = await Promise.all([
    pinHash(pin, pepper), newSessionKey(), readSessionKey(request, 'player'),
  ]);
  const result = await change(db, (state, now) => {
    ensureRegistrationOpen(state);
    const player = addPlayer(state, name, credential, now);
    if (['live', 'paused'].includes(state.round.phase)) {
      setMission(playerRound(state, player.id), randomMission(state, null, player.id));
    }
    if (oldKey) delete state.sessions[oldKey];
    storeSession(state, key, 'player', now, player.id);
    return { ok: true, playerId: player.id };
  });
  return json(result, 201, { 'Set-Cookie': cookie(request, 'player', token, SESSION_AGES.player) });
}

function ensureRegistrationOpen(state) {
  const { phase, lateJoin } = state.round;
  if (phase === 'ended' || (phase !== 'lobby' && !lateJoin)) fail(409, 'Registration is closed for this round. Check with an organizer.');
}

async function loginPlayer(request, db, env, input) {
  const pepper = checkPinPepper(env);
  const playerId = entityId(input.id);
  const pin = pinCode(input.pin);
  await rateLimit(db, `player-login:${network(request)}`, 120, 300_000);
  const { state } = await readState(db);
  const player = state.players[playerId];
  const credential = player?.credential;
  await rateLimit(db, `player-pin:${playerId}:${credential?.salt ?? 'unknown'}`, 6, 300_000);
  const attempt = await pinHash(pin, pepper, credential?.salt ?? '00000000000000000000000000000000');
  if (!player || player.removedAt || !credential || !equal(attempt.hash, credential.hash)) {
    fail(401, 'That PIN did not match. Please try again.');
  }
  const [{ token, key }, oldKey] = await Promise.all([newSessionKey(), readSessionKey(request, 'player')]);
  await change(db, (fresh, now) => {
    const target = fresh.players[playerId];
    if (!target || target.removedAt || target.credential.hash !== credential.hash) fail(401, 'That PIN did not match. Please try again.');
    target.lastActive = date(now);
    if (oldKey) delete fresh.sessions[oldKey];
    storeSession(fresh, key, 'player', now, playerId);
  });
  return json({ ok: true }, 200, { 'Set-Cookie': cookie(request, 'player', token, SESSION_AGES.player) });
}

async function playerAction(db, request, path, input) {
  const playerKey = await readSessionKey(request, 'player');
  if (!playerKey) fail(401, 'Sign in to continue.');
  return change(db, (state, now) => {
    const { playerId } = session(state, playerKey, 'player', now);
    const player = getPlayer(state, playerId);
    if (path === '/api/player/tutorial') {
      if (player.tutorialDone) return unchanged();
      player.tutorialDone = true;
      player.lastActive = date(now);
      return { ok: true };
    }
    const entry = requirePlayable(state, playerId, input);
    const actionId = requestId(input.requestId);
    if (path === '/api/progress') {
      if (!entry.mission) fail(409, 'Your mission is still being prepared.');
      if (input.missionId && input.missionId !== entry.mission.id) fail(409, 'Your mission changed. Open your current assignment to continue.');
      if (entry.progressRequests.includes(actionId)) return unchanged({ ok: true, progress: entry.progress });
      if (input.delta !== 1 && input.delta !== -1) fail(400, 'Choose one completion to add or undo.');
      setProgress(entry, Math.max(0, Math.min(entry.mission.target, entry.progress + input.delta)), now);
      entry.progressRequests.push(actionId);
      if (entry.progressRequests.length > 40) entry.progressRequests.shift();
      player.lastActive = date(now);
      return { ok: true, progress: entry.progress };
    }
    const repeat = state.round.reports.find(report => report.reporterId === playerId && report.requestId === actionId);
    if (repeat) return unchanged({ ok: true, reportId: repeat.id });
    const target = getPlayer(state, input.targetId);
    const targetState = playerRound(state, target.id);
    if (target.id === playerId || targetState.lives < 1 || !targetState.mission) fail(409, 'Choose an eligible active agent.');
    const guessText = text(input.guessText, 'your mission guess', 3, 500);
    const pending = state.round.reports.filter(report => report.status === 'pending' && report.reporterId === playerId);
    if (pending.some(report => report.targetId === target.id &&
        normalized(report.guessText ?? report.guess.title) === normalized(guessText))) {
      fail(409, 'That accusation is already awaiting review.');
    }
    if (pending.length >= 5) fail(409, 'Five reports are awaiting review. Wait for an organizer to review them.');
    if (state.round.reports.length >= 500) fail(409, 'The round has reached its report limit. Let an organizer know.');
    const report = {
      id: id(), requestId: actionId, reporterId: playerId, reporterName: player.name, targetId: target.id, targetName: target.name,
      guessText, actual: { ...targetState.mission }, status: 'pending', createdAt: date(now),
    };
    state.round.reports.push(report);
    player.lastActive = date(now);
    return { ok: true, reportId: report.id };
  });
}

function saveMission(state, input, now) {
  const title = text(input.title, 'a mission title', 2, 80);
  const description = text(input.description, 'a mission description', 5, 300);
  const target = int(input.target, 'the completion target', 1, 50);
  const active = input.active === undefined ? true : boolean(input.active, 'mission availability');
  const existing = input.id ? getMission(state, input.id) : null;
  if (!existing && Object.keys(state.missions).length >= 120) fail(409, 'The mission catalog is full.');
  const mission = existing ?? { id: id(), createdAt: date(now) };
  const assigned = Object.entries(state.round.states)
    .filter(([playerId, entry]) => !state.players[playerId]?.removedAt && catalogId(entry.mission) === mission.id);
  const materialChange = existing && (existing.title !== title || existing.description !== description || existing.target !== target);
  if (materialChange) mission.revisionId = id();
  Object.assign(mission, { title, description, target, active, updatedAt: date(now) });
  state.missions[mission.id] = mission;
  return { detail: materialChange && assigned.length ? `${mission.title} · existing assignments kept` : mission.title, missionId: mission.id };
}

function waitingAgent(state, playerId) {
  if (!['live', 'paused'].includes(state.round.phase)) fail(409, 'Start the game before using the waiting list.');
  const player = getPlayer(state, playerId);
  const entry = playerRound(state, player.id);
  if (entry.mission || entry.lives === 0) fail(409, 'This player is no longer waiting for a mission.');
  return { player, entry };
}

function editPlayer(state, input, now, credential) {
  const player = getPlayer(state, input.id);
  const entry = playerRound(state, player.id);
  const fields = [];
  if (input.name !== undefined) {
    const name = playerName(input.name);
    if (hasName(state, name, player.id)) fail(409, 'That name is already registered.');
    if (player.name !== name) {
      fields.push(`name changed from ${player.name}`);
      player.name = name;
      player.normalizedName = normalized(name);
    }
  }
  if (credential) {
    player.credential = credential;
    revokePlayerSessions(state, player.id);
    fields.push('PIN reset');
  }
  if (input.progress !== undefined || input.complete !== undefined) {
    if (!entry.mission) fail(409, 'Assign a mission before setting progress.');
    let progress = entry.progress;
    if (input.progress !== undefined) progress = int(input.progress, 'mission progress', 0, entry.mission.target);
    if (input.complete !== undefined) progress = boolean(input.complete, 'completion') ? entry.mission.target : 0;
    if (progress !== entry.progress) {
      fields.push(`progress ${entry.progress} → ${progress}`);
      setProgress(entry, progress, now);
    }
  }
  if (input.lives !== undefined) {
    const lives = int(input.lives, 'lives', 0, 2);
    if (lives !== entry.lives) {
      fields.push(`lives ${entry.lives} → ${lives}`);
      setLives(state, player, entry, lives, now);
    }
  }
  if (fields.length) recomputeEndedResults(state, now);
  return fields.length ? `${player.name} · ${fields.join(', ')}` : null;
}

function reviewReport(state, input, now, reviewer) {
  const report = state.round.reports.find(entry => entry.id === entityId(input.id));
  if (!report) fail(404, 'That report is no longer in this round.');
  const decision = input.decision;
  if (!['approved', 'rejected'].includes(decision)) fail(400, 'Choose a report decision.');
  if (report.status === decision) return null;
  if (report.status !== 'pending') fail(409, 'This report has already been resolved.');
  if (!['live', 'paused'].includes(state.round.phase)) fail(409, 'The round is no longer open for report review.');
  const reporter = getPlayer(state, report.reporterId);
  const target = getPlayer(state, report.targetId);
  const reporterState = playerRound(state, reporter.id);
  const targetState = playerRound(state, target.id);
  if (!reporterState.lives || !targetState.lives || targetState.mission?.id !== report.actual.id) {
    Object.assign(report, { status: 'cancelled', reason: 'The players or assignment changed before review.', reviewedAt: date(now), reviewedBy: reviewer });
    return `${reporter.name} reported ${target.name} · cancelled`;
  }
  Object.assign(report, { status: decision, reviewedAt: date(now), reviewedBy: reviewer });
  if (decision === 'approved') {
    const accusation = report.guessText ?? report.guess?.description ?? report.guess?.title ?? null;
    setLives(state, target, targetState, 0, now, true, '', { accusation });
    const shouldPause = input.pauseGame === undefined ? Boolean(state.round.pauseOnCatch) : boolean(input.pauseGame, 'pause on catch');
    if (shouldPause && state.round.phase === 'live') {
      advancePhase(state, 'paused', now);
      state.round.pausedByAlert = true;
    }
  } else {
    setLives(state, reporter, reporterState, reporterState.lives - 1, now, false, 'This agent lost their last life.');
  }
  return `${reporter.name} reported ${target.name} · ${decision}`;
}

function advancePhase(state, next, now) {
  const { round } = state;
  const prior = round.phase;
  if (!['live', 'paused', 'ended'].includes(next)) fail(400, 'Choose a valid game phase.');
  if (prior === next) return null;
  const legal = { lobby: ['live'], live: ['paused', 'ended'], paused: ['live', 'ended'], ended: [] };
  if (!legal[prior].includes(next)) fail(409, 'This phase change is unavailable.');
  if (prior === 'lobby') {
    if (!assignable(state).length) fail(409, 'Add at least one active mission before starting the game.');
    for (const entry of Object.values(round.states)) {
      Object.assign(entry, { lives: 2, progress: 0, completedAt: null, eliminatedAt: null, progressRequests: [] });
      if (entry.mission && !state.missions[catalogId(entry.mission)]?.active) entry.mission = null;
    }
    assignUnassigned(state);
    round.startedAt = date(now);
  }
  const timer = ensureTimer(round);
  if (next === 'live') {
    round.pausedByAlert = false;
    if (timer.enabled && prior === 'lobby') {
      timer.remainingMs = timer.durationSec * 1000;
      startTimer(timer, now);
    } else if (timer.enabled && !timer.manuallyPaused && !timer.running && timer.remainingMs > 0) {
      startTimer(timer, now);
    }
  } else {
    freezeTimer(timer, now);
  }
  round.phase = next;
  if (next === 'ended') {
    round.endedAt = date(now);
    for (const report of round.reports) {
      if (report.status === 'pending') Object.assign(report, { status: 'cancelled', reason: 'The round ended before review.', reviewedAt: date(now) });
    }
    round.results = finalResults(state, now);
    round.finaleEnabled = true;
    round.pausedByAlert = false;
    round.finale = newFinale();
    queueEvent(state, 'game_over', { title: 'Game over', message: 'Time to gather at the stage.' }, now, { duration: Math.max(8, round.duration) });
  }
  return `${prior} → ${next}`;
}

function newFinale() {
  return { stage: 'ended', winnerIndex: 0, awardIndex: 0, verdicts: {}, revealToken: id() };
}
function recomputeEndedResults(state, now) {
  const { round } = state;
  if (round.phase !== 'ended') return;
  round.results = finalResults(state, now);
  if (round.finale) {
    round.finale.winnerIndex = Math.max(0, Math.min(round.results.winners.length - 1, round.finale.winnerIndex));
    for (const key of Object.keys(round.finale.verdicts)) {
      if (!round.results.winners.some(winner => winner.id === key)) delete round.finale.verdicts[key];
    }
  }
}
function controlFinale(round, input) {
  if (round.phase !== 'ended' || !round.results) fail(409, 'End the round before presenting results.');
  const finale = round.finale ??= newFinale();
  const winners = round.results.winners;
  const lastIndex = Math.max(0, winners.length - 1);
  switch (input.op) {
    case 'verdict': {
      const playerId = entityId(input.playerId);
      if (!winners.some(winner => winner.id === playerId)) fail(400, 'Choose a winner.');
      if (![null, 'verified', 'disputed'].includes(input.verdict)) fail(400, 'Choose a stage verdict.');
      finale.verdicts[playerId] = input.verdict;
      return { detail: 'Updated stage verdict' };
    }
    case 'ended':
    case 'summary':
      finale.stage = input.op;
      break;
    case 'startWinners':
    case 'winner': {
      const index = input.index ?? 0;
      if (!Number.isSafeInteger(index)) fail(400, 'Choose a winner index.');
      finale.winnerIndex = Math.max(0, Math.min(lastIndex, index));
      finale.stage = 'winner';
      break;
    }
    case 'nextWinner':
      finale.winnerIndex = finale.stage === 'winner' ? Math.min(lastIndex, finale.winnerIndex + 1) : 0;
      finale.stage = 'winner';
      break;
    case 'prevWinner':
      finale.winnerIndex = Math.max(0, finale.winnerIndex - 1);
      finale.stage = 'winner';
      break;
    case 'awards':
      finale.stage = 'awards';
      finale.awardIndex = [1, 'all'].includes(input.index) ? input.index : 0;
      break;
    default:
      fail(400, 'Choose a finale operation.');
  }
  finale.revealToken = id();
  round.finaleEnabled = true;
  return { detail: input.op };
}

function resetRound(state, input, now) {
  const keepPlayers = boolean(input.keepPlayers, 'keeping players');
  const randomize = boolean(input.randomize, 'assigning missions in the lobby');
  const previous = state.round;
  state.history.unshift({
    id: previous.id, phase: previous.phase, startedAt: previous.startedAt, endedAt: previous.endedAt,
    archivedAt: date(now), totals: previous.results,
    reports: {
      approved: previous.reports.filter(report => report.status === 'approved').length,
      rejected: previous.reports.filter(report => report.status === 'rejected').length,
      cancelled: previous.reports.filter(report => ['cancelled', 'pending'].includes(report.status)).length,
    },
  });
  state.history.length = Math.min(3, state.history.length);
  state.round = newRound(previous, now);
  for (const [playerId, player] of Object.entries(state.players)) {
    if (!keepPlayers || player.removedAt) {
      delete state.players[playerId];
      revokePlayerSessions(state, playerId);
    } else {
      player.previousMissionId = catalogId(previous.states[playerId]?.mission) ?? null;
      state.round.states[playerId] = emptyPlayerState();
    }
  }
  const count = randomize ? assignUnassigned(state) : 0;
  return `${keepPlayers ? 'Kept registered players' : 'Cleared registered players'} · ${count} assignments`;
}

function applyStaffAction(state, input, now, env, prepared, reviewer) {
  ensureCurrentRound(state, input);
  const { round } = state;
  switch (input.action) {
    case 'missionSave':
      return saveMission(state, input, now);
    case 'missionAssignNew': {
      const { player, entry } = waitingAgent(state, input.playerId);
      const { missionId } = saveMission(state, { title: input.title, description: input.description, target: input.target, active: true }, now);
      const mission = state.missions[missionId];
      setMission(entry, mission);
      return { detail: `${player.name} · ${mission.title}`, missionId };
    }
    case 'missionPolicy': {
      const uniqueMissions = boolean(input.uniqueMissions, 'unique missions');
      if (uniqueMissions === Boolean(round.uniqueMissions)) return null;
      if (uniqueMissions && round.phase !== 'ended' && [...missionAssignmentCounts(state).values()].some(count => count > 1)) {
        fail(409, 'Reassign missions currently shared by multiple players, or enable unique missions in a new round.');
      }
      round.uniqueMissions = uniqueMissions;
      return { detail: uniqueMissions ? 'Unique missions enabled' : 'Mission reuse enabled' };
    }
    case 'missionArchive': {
      const mission = getMission(state, input.id);
      if (!mission.active) return null;
      Object.assign(mission, { active: false, updatedAt: date(now) });
      return { detail: mission.title };
    }
    case 'playerEdit': {
      const detail = editPlayer(state, input, now, prepared.credential);
      return detail && { detail };
    }
    case 'playerAssign': {
      if (round.phase === 'ended') fail(409, 'Start a new round before changing assignments.');
      const player = getPlayer(state, input.id);
      const entry = playerRound(state, player.id);
      const mission = input.missionId ? getMission(state, input.missionId) : randomMission(state, catalogId(entry.mission) ?? player.previousMissionId, player.id);
      if (!mission?.active) fail(409, round.uniqueMissions && !input.missionId ? 'No unused missions are available.' : 'Choose an active mission.');
      if (round.uniqueMissions && missionAssignmentCounts(state, player.id).has(mission.id)) {
        fail(409, 'This mission has already been assigned in this round.');
      }
      if (entry.mission?.id === (mission.revisionId ?? mission.id)) return null;
      const previousTitle = entry.mission?.title ?? 'unassigned';
      setMission(entry, mission);
      cancelReports(state, player.id, 'The target received a new mission before review.', now, true);
      return { detail: `${player.name} · ${previousTitle} → ${mission.title}` };
    }
    case 'playerAssignWaiting': {
      const { player, entry } = waitingAgent(state, input.id);
      const unused = randomMission(state, player.previousMissionId, player.id);
      const mission = unused ?? (input.allowReuse === true ? randomMission(state, player.previousMissionId, player.id, true) : null);
      if (!mission) fail(409, 'No missions are available for this assignment. Create a mission or confirm reuse.');
      setMission(entry, mission);
      return { detail: `${player.name} · ${mission.title}${unused ? '' : ' · reused by staff'}` };
    }
    case 'playerRemove': {
      const player = getPlayer(state, input.id);
      cancelReports(state, player.id, 'An involved agent was removed.', now);
      revokePlayerSessions(state, player.id);
      delete state.players[player.id];
      delete round.states[player.id];
      recomputeEndedResults(state, now);
      return { detail: player.name };
    }
    case 'assignAll': {
      if (round.phase === 'ended') fail(409, 'Start a new round before changing assignments.');
      if (!assignable(state).length) fail(409, 'Add an active mission first.');
      const count = assignUnassigned(state);
      return count ? { detail: `${count} agents assigned`, count } : null;
    }
    case 'review': {
      const detail = reviewReport(state, input, now, reviewer);
      return detail && { detail };
    }
    case 'phase': {
      const detail = advancePhase(state, input.phase, now);
      return detail && { detail };
    }
    case 'reset':
      return { detail: resetRound(state, input, now) };
    case 'timer':
      return controlTimer(round, input, now);
    case 'finale':
      return controlFinale(round, input);
    case 'settings': {
      const lateJoin = boolean(input.lateJoin, 'late registration');
      const delay = int(input.delay, 'the reveal delay in seconds', 0, 60);
      const duration = int(input.duration, 'the display duration in seconds', 2, 60);
      if (input.pauseOnCatch !== undefined) round.pauseOnCatch = boolean(input.pauseOnCatch, 'pause on catch');
      Object.assign(round, { lateJoin, delay, duration });
      return { detail: `Late registration ${lateJoin ? 'open' : 'closed'} · ${delay}s delay · ${duration}s display` };
    }
    case 'announce': {
      const title = text(input.title, 'an announcement title', 1, 90);
      const message = input.message ? text(input.message, 'an announcement message', 1, 260) : null;
      const event = queueEvent(state, 'announcement', { title, message }, now);
      return { detail: title, eventId: event.id };
    }
    case 'countdown': {
      const seconds = int(input.seconds, 'countdown seconds', 1, 600);
      const event = queueEvent(state, 'countdown', { title: 'Next mission starts soon' }, now, { duration: seconds });
      return { detail: `${seconds}s countdown`, eventId: event.id };
    }
    case 'screenIdle': {
      for (const event of round.events) {
        const status = eventStatus(event, now);
        const mandatory = ['compromised', 'eliminated'].includes(event.type);
        if (status === 'showing' || (status === 'queued' && !mandatory)) event.cancelledAt = date(now);
      }
      round.finaleEnabled = false;
      return { detail: 'Returned to the main slide' };
    }
    case 'replay': {
      const previous = round.events.find(event => event.id === entityId(input.id));
      if (!previous) fail(404, 'That presentation event is no longer available.');
      const { type, title, message, name, avatar, quip, mission, missionTitle, accusation, startAt, endAt } = previous;
      const event = queueEvent(state, type, { title, message, name, avatar, quip, mission, missionTitle, accusation }, now, { duration: (endAt - startAt) / 1000 });
      if (type === 'winners') round.finaleEnabled = true;
      return { detail: title ?? type, eventId: event.id };
    }
    case 'revealWinners': {
      controlFinale(round, { op: 'startWinners' });
      const event = queueEvent(state, 'winners', { title: 'Winner spotlight' }, now, { duration: Math.max(12, round.duration) });
      return { detail: `${round.results.winners.length} winners`, eventId: event.id };
    }
    case 'loadEventMissions': {
      let added = 0;
      for (const [title, description, target] of EVENT_MISSIONS) {
        if (!Object.values(state.missions).some(mission => normalized(mission.title) === normalized(title))) {
          saveMission(state, { title, description, target, active: true }, now);
          added += 1;
        }
      }
      return added ? { detail: `${added} JHU ASA event missions loaded`, count: added } : null;
    }
    case 'seed': {
      if (env.ALLOW_DEMO !== 'true') fail(403, 'Demo data is disabled on this installation.');
      if (round.phase !== 'lobby') fail(409, 'Return to the lobby before creating demo data.');
      let people = 0;
      let missions = 0;
      DEMO_PLAYERS.forEach((name, index) => {
        if (!hasName(state, name)) {
          addPlayer(state, name, prepared.demoCredentials[index], now);
          people += 1;
        }
      });
      for (const [title, description, target] of DEMO_MISSIONS) {
        if (!Object.values(state.missions).some(mission => normalized(mission.title) === normalized(title))) {
          saveMission(state, { title, description, target, active: true }, now);
          missions += 1;
        }
      }
      return people || missions ? { detail: `${people} demo players · ${missions} demo missions` } : null;
    }
    default:
      fail(400, 'Choose a staff action.');
  }
}

async function staffAction(request, db, env, input) {
  const key = await readSessionKey(request, 'staff');
  if (!key) fail(401, 'Sign in to continue.');
  const prepared = {};
  if ((input.action === 'playerEdit' && input.pin !== undefined) || input.action === 'seed') {
    const { state } = await readState(db);
    session(state, key, 'staff', Date.now());
    if (input.action === 'seed') {
      if (env.ALLOW_DEMO !== 'true') fail(403, 'Demo data is disabled on this installation.');
      const pepper = checkPinPepper(env);
      prepared.demoCredentials = await Promise.all(DEMO_PLAYERS.map(() => pinHash(DEMO_PIN, pepper)));
    } else {
      prepared.credential = await pinHash(pinCode(input.pin), checkPinPepper(env));
    }
  }
  const reviewer = `staff-${key.slice(0, 12)}`;
  return change(db, (state, now) => {
    session(state, key, 'staff', now);
    const result = applyStaffAction(state, input, now, env, prepared, reviewer);
    if (!result) return unchanged();
    const { detail, ...output } = result;
    recordAudit(state, input.action, detail, now, reviewer);
    return { ok: true, ...output };
  });
}

async function getPlayerRoute(request, db, path, url) {
  if (path === '/api/roster') {
    await rateLimit(db, `roster:${network(request)}`, 420, 60_000);
    const { state } = await readState(db);
    const q = normalized((url.searchParams.get('q') ?? '').normalize('NFKC').trim().slice(0, 70));
    const players = activePlayers(state).filter(player => player.normalizedName.includes(q))
      .map(({ id: playerId, name }) => ({ id: playerId, name })).sort((a, b) => a.name.localeCompare(b.name));
    return json({ players });
  }
  const [key, { state, version }] = await Promise.all([readSessionKey(request, 'player'), readState(db)]);
  const now = Date.now();
  if (path === '/api/player') return json(playerSnapshot(state, key, version, now));
  const { playerId } = session(state, key, 'player', now);
  requirePlayable(state, playerId, {});
  const players = activePlayers(state).filter(player => {
    const entry = state.round.states[player.id];
    return player.id !== playerId && entry?.lives > 0 && entry.mission;
  }).map(({ id: playerId, name }) => ({ id: playerId, name })).sort((a, b) => a.name.localeCompare(b.name));
  return json({ players });
}

export async function handleApi(request, env) {
  try {
    const url = new URL(request.url);
    const path = url.pathname;
    const db = env.DB?.withSession?.('first-primary') ?? env.DB;
    if (!db) fail(503, 'The game database is unavailable.');
    if (request.method === 'GET') {
      if (['/api/player', '/api/roster', '/api/options'].includes(path)) return await getPlayerRoute(request, db, path, url);
      if (path === '/api/staff' || path === '/api/screen') {
        const role = path === '/api/staff' ? 'staff' : 'screen';
        const key = await readSessionKey(request, role);
        if (!key) fail(401, 'Sign in to continue.');
        const { state, version } = await readState(db);
        const now = Date.now();
        session(state, key, role, now);
        return json(role === 'staff' ? staffView(state, version, env, now) : screenView(state, version, now));
      }
      fail(404, 'This game endpoint is unavailable.');
    }
    if (request.method !== 'POST') fail(405, 'This request method is unavailable.');
    requireSameOrigin(request, url);
    const logoutRole = { '/api/logout': 'player', '/api/staff/logout': 'staff', '/api/screen/logout': 'screen' }[path];
    if (logoutRole) return await logout(request, db, logoutRole);
    const input = await body(request);
    if (path === '/api/register') return await register(request, db, env, input);
    if (path === '/api/login') return await loginPlayer(request, db, env, input);
    if (path === '/api/staff/login') return await loginRole(request, db, env, 'staff', input);
    if (path === '/api/screen/login') return await loginRole(request, db, env, 'screen', input);
    if (path === '/api/staff/action') return json(await staffAction(request, db, env, input));
    if (['/api/player/tutorial', '/api/progress', '/api/report'].includes(path)) return json(await playerAction(db, request, path, input));
    fail(404, 'This game endpoint is unavailable.');
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.message }, error.status, error.headers);
    console.error('Santa game API failed:', error?.name, error?.message);
    return json({ error: 'Santa’s workshop hit a snag. Please try again.' }, 500);
  }
}
