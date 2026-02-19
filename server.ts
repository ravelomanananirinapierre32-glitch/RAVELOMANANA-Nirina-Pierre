import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Game Logic Constants (Sync with Client) ---

const COLORS = [
  { name: 'Rouge', hex: '#EF4444' },
  { name: 'Rouge foncé', hex: '#991B1B' },
  { name: 'Corail', hex: '#FB7185' },
  { name: 'Écarlate', hex: '#DC2626' },
  { name: 'Orange', hex: '#F97316' },
  { name: 'Orange foncé', hex: '#C2410C' },
  { name: 'Cuivre', hex: '#B45309' },
  { name: 'Jaune citron', hex: '#FDE047' },
  { name: 'Jaune doré', hex: '#FACC15' },
  { name: 'Moutarde', hex: '#CA8A04' },
  { name: 'Vert clair', hex: '#86EFAC' },
  { name: 'Vert foncé', hex: '#166534' },
  { name: 'Vert émeraude', hex: '#10B981' },
  { name: 'Menthe', hex: '#6EE7B7' },
  { name: 'Olive', hex: '#65A30D' },
  { name: 'Bleu clair', hex: '#7DD3FC' },
  { name: 'Bleu moyen', hex: '#3B82F6' },
  { name: 'Bleu foncé', hex: '#1E3A8A' },
  { name: 'Cobalt', hex: '#2563EB' },
  { name: 'Turquoise', hex: '#06B6D4' },
  { name: 'Violet clair', hex: '#D8B4FE' },
  { name: 'Violet foncé', hex: '#581C87' },
  { name: 'Prune', hex: '#86198F' },
  { name: 'Lavande', hex: '#A78BFA' },
  { name: 'Gris clair', hex: '#D1D5DB' },
  { name: 'Gris foncé', hex: '#4B5563' },
  { name: 'Noir', hex: '#000000' },
  { name: 'Or', hex: '#D4AF37' },
];

const PAIRS: [number, number][] = [];
for (let i = 0; i <= 6; i++) {
  for (let j = i; j <= 6; j++) {
    PAIRS.push([i, j]);
  }
}

const DECK_TEMPLATE = PAIRS.flatMap((pair, index) => {
  const color = COLORS[index];
  return [
    { id: `p${index}-a`, value: pair[0], partnerValue: pair[1], pairId: index, color: color.hex, colorName: color.name },
    { id: `p${index}-b`, value: pair[1], partnerValue: pair[0], pairId: index, color: color.hex, colorName: color.name },
  ];
});

// --- Types ---

interface Card {
  id: string;
  value: number;
  partnerValue: number;
  pairId: number;
  color: string;
  colorName: string;
}

interface Player {
  id: string;
  name: string;
  hand: Card[];
  ws: WebSocket;
}

interface GameRoom {
  id: string;
  players: Player[];
  adminId: string;
  deck: Card[];
  board: Card[];
  boardEnds: { left: number; right: number } | null;
  currentPlayerIndex: number;
  status: 'waiting' | 'playing' | 'gameOver';
  winnerId: string | null;
}

// --- Server State ---

const rooms = new Map<string, GameRoom>();

// --- Helper Functions ---

function shuffle(array: any[]) {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

function broadcast(room: GameRoom, message: any) {
  const payload = JSON.stringify(message);
  room.players.forEach(p => {
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(payload);
    }
  });
}

function getSafeRoomState(room: GameRoom, playerId: string) {
  return {
    id: room.id,
    status: room.status,
    adminId: room.adminId,
    currentPlayerIndex: room.currentPlayerIndex,
    board: room.board,
    boardEnds: room.boardEnds,
    deckCount: room.deck.length,
    winnerId: room.winnerId,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      handCount: p.hand.length,
      // Only send the hand to the owner
      hand: p.id === playerId ? p.hand : []
    }))
  };
}

// --- Server Setup ---

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
  }

  wss.on("connection", (ws) => {
    let currentPlayerId: string | null = null;
    let currentRoomId: string | null = null;

    ws.on("message", (data) => {
      const message = JSON.parse(data.toString());

      switch (message.type) {
        case "join": {
          const { roomId, playerName, playerId } = message;
          currentPlayerId = playerId;
          currentRoomId = roomId;

          let room = rooms.get(roomId);
          if (!room) {
            room = {
              id: roomId,
              players: [],
              adminId: playerId,
              deck: [],
              board: [],
              boardEnds: null,
              currentPlayerIndex: 0,
              status: 'waiting',
              winnerId: null
            };
            rooms.set(roomId, room);
          }

          // Check if player already in room (reconnect)
          const existingPlayer = room.players.find(p => p.id === playerId);
          if (existingPlayer) {
            existingPlayer.ws = ws;
            existingPlayer.name = playerName;
          } else if (room.status === 'waiting' && room.players.length < 3) {
            room.players.push({ id: playerId, name: playerName, hand: [], ws });
          } else if (room.status !== 'waiting') {
             // Reconnect logic for active game
             const p = room.players.find(p => p.id === playerId);
             if (p) p.ws = ws;
          }

          broadcast(room, { 
            type: "update", 
            room: getSafeRoomState(room, playerId) 
          });
          
          // Send full state to the joined player
          ws.send(JSON.stringify({
            type: "init",
            room: getSafeRoomState(room, playerId)
          }));
          break;
        }

        case "start": {
          if (!currentRoomId || !currentPlayerId) return;
          const room = rooms.get(currentRoomId);
          if (!room || room.adminId !== currentPlayerId || room.status !== 'waiting') return;

          // Initialize game
          const deck = shuffle(DECK_TEMPLATE);
          room.players.forEach(p => {
            p.hand = deck.splice(0, 7);
          });
          room.deck = deck;
          room.status = 'playing';
          room.board = [];
          room.boardEnds = null;
          room.currentPlayerIndex = 0;
          room.winnerId = null;

          room.players.forEach(p => {
            p.ws.send(JSON.stringify({
              type: "update",
              room: getSafeRoomState(room, p.id)
            }));
          });
          break;
        }

        case "play_card": {
          if (!currentRoomId || !currentPlayerId) return;
          const room = rooms.get(currentRoomId);
          if (!room || room.status !== 'playing') return;

          const playerIdx = room.players.findIndex(p => p.id === currentPlayerId);
          if (playerIdx !== room.currentPlayerIndex) return;

          const { cardId, side } = message;
          const player = room.players[playerIdx];
          const card = player.hand.find(c => c.id === cardId);
          if (!card) return;

          // Validation
          let valid = false;
          if (!room.boardEnds) {
            valid = true;
            room.board = [card];
            room.boardEnds = { left: card.value, right: card.partnerValue };
          } else {
            const { left, right } = room.boardEnds;
            if (side === 'left' && card.value === left) {
              room.board = [card, ...room.board];
              room.boardEnds.left = card.partnerValue;
              valid = true;
            } else if (side === 'right' && card.value === right) {
              room.board = [...room.board, card];
              room.boardEnds.right = card.partnerValue;
              valid = true;
            } else if (!side) {
               // Auto-detect side if possible
               if (card.value === left && card.value !== right) {
                  room.board = [card, ...room.board];
                  room.boardEnds.left = card.partnerValue;
                  valid = true;
               } else if (card.value === right && card.value !== left) {
                  room.board = [...room.board, card];
                  room.boardEnds.right = card.partnerValue;
                  valid = true;
               } else if (card.value === left && card.value === right) {
                  // Default to right if ambiguous
                  room.board = [...room.board, card];
                  room.boardEnds.right = card.partnerValue;
                  valid = true;
               }
            }
          }

          if (valid) {
            player.hand = player.hand.filter(c => c.id !== cardId);
            if (player.hand.length === 0) {
              room.status = 'gameOver';
              room.winnerId = player.id;
            } else {
              room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.players.length;
            }

            room.players.forEach(p => {
              p.ws.send(JSON.stringify({
                type: "update",
                room: getSafeRoomState(room, p.id)
              }));
            });
          }
          break;
        }

        case "draw": {
          if (!currentRoomId || !currentPlayerId) return;
          const room = rooms.get(currentRoomId);
          if (!room || room.status !== 'playing') return;

          const playerIdx = room.players.findIndex(p => p.id === currentPlayerId);
          if (playerIdx !== room.currentPlayerIndex) return;

          if (room.deck.length > 0) {
            const card = room.deck.pop()!;
            room.players[playerIdx].hand.push(card);
            
            // Check if player still can't play after drawing? 
            // In some domino rules, you draw until you can play or deck empty.
            // For simplicity, we just draw one and move to next player if they still can't play.
            // Actually, let's just draw one and keep it their turn for a moment so they can play it.
          } else {
            // Deck empty, skip turn
            room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.players.length;
          }

          room.players.forEach(p => {
            p.ws.send(JSON.stringify({
              type: "update",
              room: getSafeRoomState(room, p.id)
            }));
          });
          break;
        }
        
        case "skip": {
          if (!currentRoomId || !currentPlayerId) return;
          const room = rooms.get(currentRoomId);
          if (!room || room.status !== 'playing') return;

          const playerIdx = room.players.findIndex(p => p.id === currentPlayerId);
          if (playerIdx !== room.currentPlayerIndex) return;

          room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.players.length;
          
          room.players.forEach(p => {
            p.ws.send(JSON.stringify({
              type: "update",
              room: getSafeRoomState(room, p.id)
            }));
          });
          break;
        }
      }
    });

    ws.on("close", () => {
      if (currentRoomId && currentPlayerId) {
        const room = rooms.get(currentRoomId);
        if (room) {
          // We don't remove players immediately to allow reconnection
          // But we could notify others
          broadcast(room, { type: "player_disconnected", playerId: currentPlayerId });
        }
      }
    });
  });

  const PORT = 3000;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
