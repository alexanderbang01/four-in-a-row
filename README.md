# Connect Four

Connect Four against a computer opponent, built with Next.js 14 (App Router),
TypeScript, and Tailwind CSS. All game logic runs client-side.

## Getting started

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## How the bot works

All AI logic lives in [`lib/bot.ts`](lib/bot.ts) as pure functions with no
React or DOM dependencies, so it is easy to test, tune, or move into a Web
Worker. The human is always player 1, the bot player 2.

- **Easy** — picks a random valid column. If the player has an immediate
  winning move it blocks only ~50% of the time, and it never looks for its
  own wins.
- **Medium** — minimax with alpha-beta pruning at depth 4. Always takes its
  own winning move and always blocks an immediate loss. Uses a simple
  evaluation: center-weighted columns plus partial-line counting.
- **Hard** — minimax with alpha-beta at depth 8, deepening to 10 as the board
  fills and solving outright once 14 or fewer cells remain. The evaluation
  counts every open 4-in-a-row window, weights the center, and counts
  immediate threats so forks (two winning cells at once) are scored as
  nearly decisive.

Tuning knobs are all constants near the top of `lib/bot.ts`
(`COLUMN_WEIGHTS`, the window scores in `windowScore`, the depths in
`hardDepth`). `getBotMove` accepts an injectable RNG for deterministic tests.

The bot currently computes on the main thread behind a short delay
(`BOT_DELAY_MS` in `app/page.tsx`). If you push the search deeper and the UI
starts to stutter, `getBotMove` can be moved into a Web Worker unchanged.

## Sounds

The game already calls `playSound()` from [`lib/sounds.ts`](lib/sounds.ts) on
drop, win, lose, and draw. Audio is stubbed; register handlers with
`registerSound(event, fn)` to switch it on.

## Structure

```
app/
  page.tsx             game state (useReducer) and layout
  layout.tsx           fonts and metadata
components/
  Board.tsx            columns, hover preview, click handling
  Cell.tsx             hole, disc, drop/win animations
  DifficultySelector.tsx
  GameStatus.tsx       turn indicator and end-of-round message
  ScoreBoard.tsx       running score across rounds
lib/
  gameLogic.ts         board state, move validation, win detection
  bot.ts               minimax + the three difficulty levels
  sounds.ts            sound event stubs
  types.ts
```
