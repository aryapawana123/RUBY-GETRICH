import Peer from 'peerjs';

const ROOM_PREFIX = 'rgr-mabar-v1-';
const BC_PREFIX = 'rgr-mabar-bc-';

/**
 * Menghasilkan 5-digit kode room unik tanpa huruf/angka rancu (O/0, I/1).
 */
export function createRoomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 5; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

/**
 * Sesi Mabar Hybrid (PeerJS WebRTC P2P + BroadcastChannel untuk antar-tab lokal instan).
 * Host-Authoritative: host menerima DataConnection dari client & menyiarkan state ke semua teman.
 */
export function createMultiplayerSession({
  mode, // 'host' | 'client'
  roomCode,
  onReady,
  onMessage,
  onPeerConnect,
  onPeerDisconnect,
  onError,
}) {
  const cleanCode = String(roomCode || '').trim().toUpperCase();
  const hostPeerId = `${ROOM_PREFIX}${cleanCode}`;
  const selfFallbackId =
    mode === 'host'
      ? hostPeerId
      : `client-${Math.random().toString(36).slice(2, 8)}`;

  let selfId = selfFallbackId;
  let destroyed = false;
  let readyFired = false;

  const conns = new Map(); // peerId -> DataConnection
  const knownPeers = new Set(); // tracked peerIds (including BroadcastChannel tabs)
  const seenMsgIds = new Set();
  const seenQueue = [];

  const rememberMsg = (msgId) => {
    if (!msgId) return true;
    if (seenMsgIds.has(msgId)) return false;
    seenMsgIds.add(msgId);
    seenQueue.push(msgId);
    if (seenQueue.length > 400) {
      const oldest = seenQueue.shift();
      seenMsgIds.delete(oldest);
    }
    return true;
  };

  let bc = null;
  try {
    bc = new BroadcastChannel(`${BC_PREFIX}${cleanCode}`);
  } catch {
    bc = null;
  }

  let peer = null;
  let hostConn = null;

  const listeners = new Set();
  if (typeof onMessage === 'function') listeners.add({ onMessage, onPeerConnect, onPeerDisconnect, onError });

  const emitMessage = (pkt, sender) => {
    listeners.forEach((l) => l.onMessage?.(pkt, sender));
  };
  const emitPeerConnect = (pid) => {
    listeners.forEach((l) => l.onPeerConnect?.(pid));
  };
  const emitPeerDisconnect = (pid) => {
    listeners.forEach((l) => l.onPeerDisconnect?.(pid));
  };
  const emitError = (msg) => {
    listeners.forEach((l) => l.onError?.(msg));
  };

  const handleIncomingPacket = (packet, fromPeerId) => {
    if (destroyed || !packet || typeof packet !== 'object') return;
    if (packet._targetId && packet._targetId !== selfId) return;
    if (packet._senderId === selfId) return;
    if (!rememberMsg(packet._msgId)) return;

    const sender = packet._senderId || fromPeerId;

    if (mode === 'host' && packet.type === '__BC_HELLO' && sender) {
      if (!knownPeers.has(sender)) {
        knownPeers.add(sender);
        emitPeerConnect(sender);
      }
      sendRaw({ type: '__BC_WELCOME', hostId: selfId }, sender);
      return;
    }

    if (mode === 'client' && packet.type === '__BC_WELCOME') {
      if (!readyFired) {
        readyFired = true;
        onReady?.(selfId);
      }
      return;
    }

    if (mode === 'host' && packet.type === '__CLIENT_LEAVE' && sender) {
      knownPeers.delete(sender);
      conns.delete(sender);
      emitPeerDisconnect(sender);
      return;
    }

    if (packet.type === '__HOST_CLOSED') {
      emitError('Host menutup room permainan.');
      return;
    }

    emitMessage(packet, sender);
  };

  const makePacket = (payload, targetId = null) => {
    const _msgId = `${selfId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    rememberMsg(_msgId);
    const pkt = {
      ...payload,
      _msgId,
      _senderId: selfId,
      _ts: Date.now(),
    };
    if (targetId) pkt._targetId = targetId;
    return pkt;
  };

  const sendRaw = (payload, targetId = null) => {
    if (destroyed) return;
    const pkt = makePacket(payload, targetId);

    if (bc) {
      try {
        bc.postMessage(pkt);
      } catch {
        // ignore closed channel
      }
    }

    if (mode === 'host') {
      if (targetId) {
        const c = conns.get(targetId);
        if (c?.open) {
          try {
            c.send(pkt);
          } catch {
            // ignore
          }
        }
      } else {
        conns.forEach((c) => {
          if (c?.open) {
            try {
              c.send(pkt);
            } catch {
              // ignore
            }
          }
        });
      }
    } else if (hostConn?.open) {
      try {
        hostConn.send(pkt);
      } catch {
        // ignore
      }
    }
  };

  if (bc) {
    bc.onmessage = (ev) => {
      handleIncomingPacket(ev.data, ev.data?._senderId);
    };
  }

  try {
    peer = mode === 'host' ? new Peer(hostPeerId) : new Peer(selfFallbackId);

    peer.on('open', (assignedId) => {
      if (destroyed) return;
      selfId = assignedId || selfId;

      if (mode === 'host') {
        if (!readyFired) {
          readyFired = true;
          onReady?.(selfId);
        }
      } else {
        // Announce via BroadcastChannel immediately for same-browser local tabs
        if (bc) {
          sendRaw({ type: '__BC_HELLO' });
        }
        // Connect over PeerJS P2P to Host
        try {
          const conn = peer.connect(hostPeerId, { reliable: true });
          hostConn = conn;
          conn.on('open', () => {
            if (destroyed) return;
            if (!readyFired) {
              readyFired = true;
              onReady?.(selfId);
            }
          });
          conn.on('data', (data) => {
            handleIncomingPacket(data, conn.peer);
          });
          conn.on('close', () => {
            if (!destroyed) {
              emitPeerDisconnect(hostPeerId);
            }
          });
          conn.on('error', () => {
            // BroadcastChannel fallback might still keep local tab connected
          });
        } catch {
          // ignore
        }
      }
    });

    if (mode === 'host') {
      peer.on('connection', (conn) => {
        if (destroyed) return;
        const pid = conn.peer;
        conns.set(pid, conn);

        conn.on('open', () => {
          if (destroyed) return;
          if (!knownPeers.has(pid)) {
            knownPeers.add(pid);
          }
          emitPeerConnect(pid);
        });

        conn.on('data', (data) => {
          handleIncomingPacket(data, pid);
        });

        conn.on('close', () => {
          conns.delete(pid);
          knownPeers.delete(pid);
          emitPeerDisconnect(pid);
        });

        conn.on('error', () => {
          conns.delete(pid);
          knownPeers.delete(pid);
          emitPeerDisconnect(pid);
        });
      });
    }

    peer.on('error', (err) => {
      if (destroyed) return;
      const msg = err?.type === 'unavailable-id'
        ? `Kode room ${cleanCode} sedang dipakai tab/host lain.`
        : err?.type === 'peer-unavailable'
          ? `Room ${cleanCode} tidak ditemukan atau Host belum membuka room.`
          : err?.message || 'Koneksi room P2P mengalami gangguan.';

      // If client already connected via BroadcastChannel, don't block local testing
      if (readyFired && mode === 'client' && err?.type === 'peer-unavailable') {
        return;
      }
      emitError(msg);
    });
  } catch (err) {
    emitError(err?.message || 'Gagal menginisialisasi WebRTC Peer.');
  }

  return {
    mode,
    roomCode: cleanCode,
    getSelfId: () => selfId,
    isConnected: () => readyFired,
    addListener: (listenerObj) => {
      listeners.add(listenerObj);
      return () => listeners.delete(listenerObj);
    },
    broadcast: (payload) => sendRaw(payload, null),
    sendToHost: (payload) => sendRaw(payload, mode === 'client' ? hostPeerId : null),
    sendTo: (peerId, payload) => sendRaw(payload, peerId),
    destroy: () => {
      if (destroyed) return;
      if (mode === 'host') {
        sendRaw({ type: '__HOST_CLOSED' });
      } else {
        sendRaw({ type: '__CLIENT_LEAVE' });
      }
      destroyed = true;
      conns.forEach((c) => {
        try {
          c.close();
        } catch {
          // ignore
        }
      });
      conns.clear();
      try {
        hostConn?.close();
      } catch {
        // ignore
      }
      try {
        bc?.close();
      } catch {
        // ignore
      }
      try {
        peer?.destroy();
      } catch {
        // ignore
      }
    },
  };
}
