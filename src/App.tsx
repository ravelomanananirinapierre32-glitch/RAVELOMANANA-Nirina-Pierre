/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  RotateCcw, 
  Printer, 
  Play, 
  Info, 
  ChevronLeft, 
  ChevronRight,
  User,
  Cpu,
  Trophy,
  LayoutGrid,
  Share2,
  Copy,
  Check,
  Users,
  Crown
} from 'lucide-react';

// --- Types ---

type Card = {
  id: string;
  value: number;
  partnerValue: number;
  pairId: number;
  color: string;
  colorName: string;
};

type GameState = 'menu' | 'waiting' | 'playing' | 'print' | 'gameOver';

type Player = {
  id: string;
  name: string;
  hand: Card[];
  handCount?: number;
  isBot?: boolean;
};

type RoomState = {
  id: string;
  status: 'waiting' | 'playing' | 'gameOver';
  adminId: string;
  currentPlayerIndex: number;
  board: Card[];
  boardEnds: { left: number; right: number } | null;
  deckCount: number;
  winnerId: string | null;
  players: Player[];
};

// --- Constants ---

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

const PAIRS = (() => {
  const pairs: [number, number][] = [];
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      pairs.push([i, j]);
    }
  }
  return pairs;
})();

const DECK: Card[] = PAIRS.flatMap((pair, index) => {
  const color = COLORS[index];
  return [
    { id: `p${index}-a`, value: pair[0], partnerValue: pair[1], pairId: index, color: color.hex, colorName: color.name },
    { id: `p${index}-b`, value: pair[1], partnerValue: pair[0], pairId: index, color: color.hex, colorName: color.name },
  ];
});

// --- Components ---

const CardComponent: React.FC<{ 
  card: Card; 
  isBack?: boolean; 
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  showPartner?: boolean;
}> = ({ card, isBack = false, onClick, className = "", disabled = false, showPartner = false }) => {
  return (
    <motion.div
      layout
      whileHover={!disabled && !isBack ? { scale: 1.05, y: -10 } : {}}
      whileTap={!disabled && !isBack ? { scale: 0.95 } : {}}
      onClick={!disabled ? onClick : undefined}
      className={`relative w-24 h-36 sm:w-32 sm:h-48 rounded-xl shadow-lg cursor-pointer overflow-hidden border border-black/5 ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {isBack ? (
        <div className="w-full h-full bg-slate-100 flex items-center justify-center p-4">
          <div className="w-full h-full border-2 border-slate-300 rounded-lg flex flex-wrap gap-1 p-2 opacity-20">
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} className="w-2 h-2 bg-slate-400 rounded-full" />
            ))}
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
             <div className="w-12 h-12 border-4 border-slate-300 rounded-full flex items-center justify-center">
                <div className="w-6 h-6 bg-slate-300 rounded-full" />
             </div>
          </div>
        </div>
      ) : (
        <div className="w-full h-full bg-white flex flex-col items-center justify-center relative p-4">
          {/* Top Right Circle */}
          <div 
            className="absolute top-2 right-2 w-4 h-4 sm:w-6 sm:h-6 rounded-full shadow-inner flex items-center justify-center text-[8px] sm:text-[10px] font-bold text-white"
            style={{ backgroundColor: card.color }}
          >
            {showPartner && card.partnerValue}
          </div>
          
          {/* Main Number */}
          <span className="text-5xl sm:text-7xl font-bold text-slate-900 select-none">
            {card.value}
          </span>
          
          {/* Bottom Left Circle */}
          <div 
            className="absolute bottom-2 left-2 w-4 h-4 sm:w-6 sm:h-6 rounded-full shadow-inner flex items-center justify-center text-[8px] sm:text-[10px] font-bold text-white"
            style={{ backgroundColor: card.color }}
          >
            {showPartner && card.partnerValue}
          </div>

          {!disabled && !showPartner && (
            <div className="absolute bottom-1 right-2 text-[10px] font-bold text-slate-300">
              Pair: {card.partnerValue}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};

export default function App() {
  const [view, setView] = useState<GameState>('menu');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [playerId] = useState(() => {
    const saved = localStorage.getItem('splity_player_id');
    if (saved) return saved;
    const newId = Math.random().toString(36).substring(7);
    localStorage.setItem('splity_player_id', newId);
    return newId;
  });
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('splity_player_name') || `Joueur ${Math.floor(Math.random() * 1000)}`);
  const [message, setMessage] = useState<string>("");
  const [copied, setCopied] = useState(false);
  
  const socketRef = useRef<WebSocket | null>(null);

  // --- Multi-player Logic ---

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const roomId = urlParams.get('room');
    if (roomId) {
      connectToRoom(roomId);
    }
  }, []);

  const connectToRoom = (roomId: string) => {
    if (socketRef.current) socketRef.current.close();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}`);
    socketRef.current = socket;

    socket.onopen = () => {
      socket.send(JSON.stringify({
        type: 'join',
        roomId,
        playerName,
        playerId
      }));
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'update' || data.type === 'init') {
        setRoom(data.room);
        if (data.room.status === 'playing') setView('playing');
        else if (data.room.status === 'waiting') setView('waiting');
        else if (data.room.status === 'gameOver') setView('gameOver');
      }
    };

    socket.onclose = () => {
      setMessage("Déconnecté du serveur.");
    };
  };

  const createOnlineGame = () => {
    const roomId = Math.random().toString(36).substring(7);
    window.history.pushState({}, '', `?room=${roomId}`);
    connectToRoom(roomId);
  };

  const startGame = () => {
    socketRef.current?.send(JSON.stringify({ type: 'start' }));
  };

  const playCard = (cardId: string, side: 'left' | 'right' | null = null) => {
    socketRef.current?.send(JSON.stringify({ type: 'play_card', cardId, side }));
  };

  const drawCard = () => {
    socketRef.current?.send(JSON.stringify({ type: 'draw' }));
  };

  const skipTurn = () => {
    socketRef.current?.send(JSON.stringify({ type: 'skip' }));
  };

  const copyInviteLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- Views ---

  const MenuView = () => {
    const [showRules, setShowRules] = useState(false);

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-12"
        >
          <div className="relative w-48 h-48 mx-auto mb-6 flex items-center justify-center">
            <motion.div 
              animate={{ rotate: [-5, 5, -5] }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              className="absolute w-24 h-36 bg-red-500 rounded-xl shadow-xl border-4 border-white flex items-center justify-center -translate-x-8 -rotate-12 z-10"
            >
               <div className="w-12 h-12 bg-white/20 rounded-full" />
            </motion.div>
            <motion.div 
              animate={{ rotate: [5, -5, 5] }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              className="absolute w-24 h-36 bg-white rounded-xl shadow-xl border-4 border-slate-200 flex flex-col items-center justify-center translate-x-8 rotate-12 z-20"
            >
               <div className="w-4 h-4 bg-slate-900 rounded-full mb-4" />
               <div className="w-16 h-1 bg-slate-200 mb-4" />
               <div className="w-4 h-4 bg-slate-900 rounded-full" />
            </motion.div>
            <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
               <div className="w-full h-12 bg-blue-500/20 blur-3xl rounded-full" />
            </div>
          </div>

          <h1 className="text-6xl font-black text-slate-900 tracking-tighter mb-2">
            SPLITY <span className="text-blue-600">CARD</span>
          </h1>
          <p className="text-slate-500 font-medium max-w-md mx-auto">
            Le domino réinventé. 56 cartes, 28 paires de couleurs, une infinité de stratégies.
          </p>
        </motion.div>

        <div className="mb-8 w-full max-w-sm mx-auto">
          <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Votre Pseudo</label>
          <input 
            type="text" 
            value={playerName}
            onChange={(e) => {
              const val = e.target.value.slice(0, 15);
              setPlayerName(val);
              localStorage.setItem('splity_player_name', val);
            }}
            className="w-full bg-white border-2 border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-700 focus:border-blue-500 outline-none transition-all text-center"
            placeholder="Entrez votre nom..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
          <button 
            onClick={createOnlineGame}
            className="flex items-center justify-center gap-3 bg-slate-900 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-slate-800 transition-all shadow-xl hover:shadow-2xl active:scale-95"
          >
            <Users size={24} />
            Créer une Partie en Ligne
          </button>
          <button 
            onClick={() => setView('print')}
            className="flex items-center justify-center gap-3 bg-white text-slate-900 border-2 border-slate-200 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-slate-50 transition-all shadow-md hover:shadow-lg active:scale-95"
          >
            <LayoutGrid size={24} />
            Voir le Deck
          </button>
          <button 
            onClick={() => setShowRules(!showRules)}
            className="sm:col-span-2 flex items-center justify-center gap-3 bg-slate-200 text-slate-600 px-8 py-3 rounded-2xl font-bold hover:bg-slate-300 transition-all active:scale-95"
          >
            <Info size={20} />
            Règles du Jeu
          </button>
        </div>

        <AnimatePresence>
          {showRules && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-8 text-left bg-white p-6 rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden"
            >
              <h3 className="font-bold text-slate-900 mb-2">Comment jouer ? (Style Domino)</h3>
              <ul className="text-sm text-slate-600 space-y-2 list-disc pl-4">
                <li>Chaque domino est séparé en 2 cartes (ex: le domino 0-5 devient une carte 0 et une carte 5).</li>
                <li>Le but est de se débarrasser de toutes ses cartes.</li>
                <li>On ne peut poser une carte que si son chiffre correspond à l'une des deux extrémités de la table.</li>
                <li><strong>Mécanique Split :</strong> Quand vous posez une carte, l'extrémité de la table change et devient le "partenaire" de cette carte (indiqué par le code couleur).</li>
                <li>Si vous ne pouvez pas jouer, vous devez piocher une carte.</li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const WaitingView = () => (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 max-w-md w-full">
        <h2 className="text-3xl font-black text-slate-900 mb-2">SALLE D'ATTENTE</h2>
        <p className="text-slate-500 mb-8">Partagez le lien pour inviter des joueurs (Max 3)</p>
        
        <div className="flex items-center gap-2 bg-slate-100 p-3 rounded-xl mb-8 border border-slate-200">
          <input 
            type="text" 
            readOnly 
            value={window.location.href} 
            className="bg-transparent flex-1 text-sm font-mono text-slate-600 outline-none"
          />
          <button 
            onClick={copyInviteLink}
            className="p-2 bg-white rounded-lg shadow-sm hover:bg-slate-50 transition-colors"
          >
            {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
          </button>
        </div>

        <div className="space-y-3 mb-8">
          {room?.players.map((p, i) => (
            <div key={p.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-slate-900 rounded-full flex items-center justify-center text-white text-xs font-bold">
                  {p.name[0].toUpperCase()}
                </div>
                <span className="font-bold text-slate-700">{p.name} {p.id === playerId && "(Vous)"}</span>
              </div>
              {room.adminId === p.id && <Crown size={16} className="text-yellow-500" />}
            </div>
          ))}
          {Array.from({ length: 3 - (room?.players.length || 0) }).map((_, i) => (
            <div key={i} className="p-3 border-2 border-dashed border-slate-200 rounded-xl text-slate-300 text-sm font-medium">
              En attente d'un joueur...
            </div>
          ))}
        </div>

        {room?.adminId === playerId ? (
          <button 
            onClick={startGame}
            disabled={room.players.length < 2}
            className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Démarrer la Partie
          </button>
        ) : (
          <div className="text-sm font-bold text-blue-600 animate-pulse">
            En attente de l'admin pour démarrer...
          </div>
        )}
      </div>
    </div>
  );

  const GameView = () => {
    if (!room) return null;
    const user = room.players.find(p => p.id === playerId);
    const otherPlayers = room.players.filter(p => p.id !== playerId);
    const isUserTurn = room.players[room.currentPlayerIndex]?.id === playerId;

    return (
      <div className="min-h-screen bg-slate-100 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm z-20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center text-white font-bold">S</div>
            <h1 className="text-xl font-black tracking-tighter">SPLITY CARD</h1>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
              <span className="text-sm font-bold text-slate-600">Pioche: {room.deckCount}</span>
            </div>
            <button 
              onClick={() => {
                window.history.pushState({}, '', window.location.pathname);
                setView('menu');
              }}
              className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <RotateCcw size={20} />
            </button>
          </div>
        </div>

        {/* Main Board */}
        <div className="flex-1 relative flex flex-col items-center justify-center p-4 overflow-hidden">
          {/* Other Players */}
          <div className="absolute top-8 flex gap-4">
            {otherPlayers.map(p => {
              const isTurn = room.players[room.currentPlayerIndex]?.id === p.id;
              return (
                <div key={p.id} className={`flex items-center gap-3 px-4 py-2 rounded-2xl border-2 transition-all ${isTurn ? 'bg-blue-600 border-blue-400 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-600'}`}>
                  <User size={20} />
                  <span className="font-bold">{p.name}</span>
                  <span className="bg-black/10 px-2 py-0.5 rounded-md text-xs">{p.handCount} cartes</span>
                </div>
              );
            })}
          </div>

          {/* Played Cards Area */}
          <div className="w-full max-w-full overflow-x-auto py-12 flex items-center justify-center min-h-[300px] scrollbar-hide">
            <div className="flex gap-2 px-12 items-center">
              <AnimatePresence mode="popLayout">
                {!room.boardEnds ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="w-32 h-48 border-2 border-dashed border-slate-300 rounded-xl flex items-center justify-center text-slate-400 text-center p-4"
                  >
                    <p className="text-sm font-medium">Posez la première carte ici</p>
                  </motion.div>
                ) : (
                  <>
                    <div className="flex flex-col items-center mr-4">
                      <span className="text-[10px] uppercase font-bold text-slate-400 mb-1">Extrémité</span>
                      <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                        {room.boardEnds.left}
                      </div>
                    </div>

                    {room.board.map((card, idx) => (
                      <motion.div
                        key={`${card.id}-${idx}`}
                        initial={{ scale: 0.5, opacity: 0, x: 50 }}
                        animate={{ scale: 1, opacity: 1, x: 0 }}
                        className="flex-shrink-0"
                      >
                        <CardComponent 
                          card={card} 
                          disabled 
                          className="shadow-md" 
                          showPartner={idx === 0 || idx === room.board.length - 1} 
                        />
                      </motion.div>
                    ))}

                    <div className="flex flex-col items-center ml-4">
                      <span className="text-[10px] uppercase font-bold text-slate-400 mb-1">Extrémité</span>
                      <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold shadow-lg">
                        {room.boardEnds.right}
                      </div>
                    </div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Status Message */}
          <div className="absolute bottom-48 bg-white/80 backdrop-blur px-6 py-2 rounded-full border border-slate-200 shadow-sm">
            <p className="text-sm font-bold text-slate-700">
              {isUserTurn ? "C'est votre tour !" : `C'est au tour de ${room.players[room.currentPlayerIndex]?.name}`}
            </p>
          </div>
        </div>

        {/* User Hand */}
        <div className="bg-white border-t border-slate-200 p-6 z-20 shadow-[0_-10px_30px_rgba(0,0,0,0.05)]">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <div className={`flex items-center gap-3 px-4 py-2 rounded-2xl border-2 transition-all ${isUserTurn ? 'bg-blue-600 border-blue-400 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-600'}`}>
                <User size={20} />
                <span className="font-bold">Votre Main</span>
                <span className="bg-black/10 px-2 py-0.5 rounded-md text-xs">{user?.hand.length} cartes</span>
              </div>
              
              <div className="flex gap-3">
                <button 
                  onClick={drawCard}
                  disabled={!isUserTurn || room.deckCount === 0}
                  className="flex items-center gap-2 bg-slate-100 text-slate-900 px-6 py-2 rounded-xl font-bold hover:bg-slate-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Piocher
                </button>
                <button 
                  onClick={skipTurn}
                  disabled={!isUserTurn}
                  className="flex items-center gap-2 bg-slate-900 text-white px-6 py-2 rounded-xl font-bold hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Passer
                </button>
              </div>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide min-h-[150px]">
              {user?.hand.map(card => {
                const playable = !room.boardEnds || card.value === room.boardEnds.left || card.value === room.boardEnds.right;
                return (
                  <CardComponent 
                    key={card.id} 
                    card={card} 
                    onClick={() => isUserTurn && playable && playCard(card.id)}
                    disabled={!isUserTurn || !playable}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const PrintView = () => (
    <div className="min-h-screen bg-white p-4 sm:p-8 print:p-0">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8 sticky top-0 bg-white/80 backdrop-blur-md py-4 z-10 border-b border-slate-100 print:hidden">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Prototype Imprimable</h2>
            <p className="text-slate-500">Toutes les 56 cartes du jeu Splity Card (Prêt pour A4)</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => window.print()}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              <Printer size={18} />
              Imprimer
            </button>
            <button 
              onClick={() => setView('menu')}
              className="flex items-center gap-2 bg-slate-100 text-slate-600 px-4 py-2 rounded-lg font-semibold hover:bg-slate-200 transition-colors"
            >
              Retour
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 print:grid-cols-4 print:gap-8">
          {DECK.map(card => (
            <div key={card.id} className="flex flex-col items-center gap-2 break-inside-avoid mb-4">
              <CardComponent 
                card={card} 
                disabled 
                className="print:shadow-none print:border-slate-300" 
                showPartner 
              />
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 print:text-slate-900">{card.colorName}</span>
                <span className="text-[8px] font-bold text-slate-300">Paire: {card.value}-{card.partnerValue}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const GameOverView = () => (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 text-center text-white">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="mb-8"
      >
        <div className="w-24 h-24 bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_50px_rgba(234,179,8,0.3)]">
          <Trophy size={48} />
        </div>
        <h2 className="text-5xl font-black mb-2">PARTIE TERMINÉE</h2>
        <p className="text-2xl text-slate-400 font-bold">
          {room?.winnerId === playerId ? "FÉLICITATIONS ! VOUS AVEZ GAGNÉ !" : `${room?.players.find(p => p.id === room.winnerId)?.name} A GAGNÉ !`}
        </p>
      </motion.div>

      <div className="flex gap-4">
        <button 
          onClick={() => {
            window.history.pushState({}, '', window.location.pathname);
            setView('menu');
          }}
          className="bg-white text-slate-900 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-slate-100 transition-all"
        >
          Menu Principal
        </button>
      </div>
    </div>
  );

  return (
    <div className="font-sans selection:bg-blue-100 selection:text-blue-900">
      {view === 'menu' && <MenuView />}
      {view === 'waiting' && <WaitingView />}
      {view === 'playing' && <GameView />}
      {view === 'print' && <PrintView />}
      {view === 'gameOver' && <GameOverView />}
    </div>
  );
}
