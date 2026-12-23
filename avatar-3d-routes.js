module.exports = function registerAvatar3DRoutes(app, supabaseAdmin, getAuthUser, io) {
  const DEFAULT_CONFIGS = {
    female: {
      gender: 'female',
      skinTone: '#8d5524',
      height: 1.0,
      build: 1.0,
      faceMorphs: { jaw: 0.5, cheekbones: 0.5, eyes: 0.5, lips: 0.5 },
      hairStyle: 'afro_puff',
      hairColor: '#111827',
      facialDetail: 'natural_glow',
      outfitId: 'coastal_set_f1',
      outfitColor: '#38bdf8',
      accessoryId: 'none'
    },
    male: {
      gender: 'male',
      skinTone: '#8d5524',
      height: 1.04,
      build: 1.02,
      faceMorphs: { jaw: 0.55, cheekbones: 0.5, eyes: 0.5, lips: 0.5 },
      hairStyle: 'taper_fade',
      hairColor: '#111827',
      facialDetail: 'clean_cut',
      outfitId: 'coastal_set_m1',
      outfitColor: '#38bdf8',
      accessoryId: 'none'
    }
  };

  // 1. Fetch User Profile + Gender-Locked Avatar Preset
  app.get('/api/avatar-3d/me', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const { data } = await supabaseAdmin
        .from('users')
        .select('id, display_name, gender, avatar_config')
        .eq('id', user.id)
        .maybeSingle();

      const lockedGender = (data?.gender || data?.avatar_config?.gender || 'female').toLowerCase() === 'male' ? 'male' : 'female';
      const basePreset = DEFAULT_CONFIGS[lockedGender];
      const mergedConfig = {
        ...basePreset,
        ...(data?.avatar_config || {}),
        gender: lockedGender
      };

      res.json({
        userId: user.id,
        displayName: data?.display_name || user.user_metadata?.full_name || 'Player',
        lockedGender,
        avatarConfig: mergedConfig
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 2. Save PES-Style Avatar Customization (Enforcing Gender Lock)
  app.post('/api/avatar-3d/save', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const { avatarConfig } = req.body;
      if (!avatarConfig || typeof avatarConfig !== 'object') {
        return res.status(400).json({ error: 'Invalid avatarConfig payload' });
      }

      const { data: existing } = await supabaseAdmin
        .from('users')
        .select('gender, avatar_config')
        .eq('id', user.id)
        .maybeSingle();

      const lockedGender = (existing?.gender || existing?.avatar_config?.gender || avatarConfig.gender || 'female').toLowerCase() === 'male' ? 'male' : 'female';
      const sanitizedConfig = {
        ...DEFAULT_CONFIGS[lockedGender],
        ...avatarConfig,
        gender: lockedGender
      };

      const { error } = await supabaseAdmin
        .from('users')
        .update({ avatar_config: sanitizedConfig })
        .eq('id', user.id);

      if (error) return res.status(500).json({ error: error.message });
      res.json({ ok: true, avatarConfig: sanitizedConfig });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 3. Real-Time Socket.IO Relays for Unity 6 (URP) Client
  const wrestleMatches = new Map();

  io.on('connection', (socket) => {
    // Enter / Leave Coastal City Room Instance
    socket.on('avatar3d:join', (payload) => {
      if (!payload?.convoId) return;
      const room = `avatar3d:${payload.convoId}`;
      socket.join(room);
      socket.data.a3dRoom = room;
      socket.data.a3dUserId = payload.userId || socket.id;
      socket.to(room).emit('avatar3d:peer_joined', {
        userId: socket.data.a3dUserId,
        displayName: payload.displayName || 'Partner',
        avatarConfig: payload.avatarConfig || null,
        district: payload.district || 'coastal_promenade'
      });
    });

    socket.on('avatar3d:sync_state', (payload) => {
      if (!payload?.convoId) return;
      socket.to(`avatar3d:${payload.convoId}`).emit('avatar3d:peer_state', payload);
    });

    // Low-Bandwidth 15-20Hz Transform & Locomotion Sync
    socket.on('avatar3d:transform', (payload) => {
      if (!payload?.convoId) return;
      socket.volatile.to(`avatar3d:${payload.convoId}`).emit('avatar3d:transform', {
        userId: payload.userId || socket.data.a3dUserId,
        x: Number(payload.x || 0),
        y: Number(payload.y || 0),
        z: Number(payload.z || 0),
        yaw: Number(payload.yaw || 0),
        speed: Number(payload.speed || 0),
        animState: payload.animState || 'idle'
      });
    });

    // Paired & Anchored Social Interactions (Hold Hands, Hug, Kiss, Dance, Sit)
    socket.on('avatar3d:action_request', (payload) => {
      if (!payload?.convoId) return;
      socket.to(`avatar3d:${payload.convoId}`).emit('avatar3d:action_request', {
        fromUserId: payload.fromUserId || socket.data.a3dUserId,
        actionId: payload.actionId,
        label: payload.label,
        anchorPos: payload.anchorPos || { x: 0, y: 0, z: 0 },
        anchorYaw: Number(payload.anchorYaw || 0),
        durationSec: Number(payload.durationSec || 12)
      });
    });

    socket.on('avatar3d:action_accept', (payload) => {
      if (!payload?.convoId) return;
      io.to(`avatar3d:${payload.convoId}`).emit('avatar3d:action_start', {
        actionId: payload.actionId,
        label: payload.label,
        initiatorId: payload.fromUserId,
        partnerId: payload.partnerId || socket.data.a3dUserId,
        anchorPos: payload.anchorPos || { x: 0, y: 0, z: 0 },
        anchorYaw: Number(payload.anchorYaw || 0),
        durationSec: Number(payload.durationSec || 12)
      });
    });

    // Friendly Non-Lethal Wrestling Contest State Relay
    socket.on('avatar3d:wrestle_state', (payload) => {
      if (!payload?.convoId) return;
      const key = String(payload.convoId);
      const nextState = {
        convoId: key,
        round: Number(payload.round || 1),
        status: payload.status || 'countdown', // 'countdown' | 'active' | 'round_end' | 'reset'
        p1Id: payload.p1Id || '',
        p2Id: payload.p2Id || '',
        p1Stamina: Math.max(0, Math.min(100, Number(payload.p1Stamina ?? 100))),
        p2Stamina: Math.max(0, Math.min(100, Number(payload.p2Stamina ?? 100))),
        balanceMeter: Math.max(-1, Math.min(1, Number(payload.balanceMeter ?? 0))),
        winnerId: payload.winnerId || null,
        arenaAnchor: payload.arenaAnchor || { x: 0, y: 0, z: 0 }
      };
      wrestleMatches.set(key, nextState);
      io.to(`avatar3d:${key}`).emit('avatar3d:wrestle_state', nextState);
    });

    // WebRTC Voice Signaling + Real-Time Lip-Sync Level Relay
    socket.on('avatar3d:voice_signal', (payload) => {
      if (!payload?.convoId) return;
      socket.to(`avatar3d:${payload.convoId}`).emit('avatar3d:voice_signal', payload);
    });

    socket.on('avatar3d:speak', (payload) => {
      if (!payload?.convoId) return;
      socket.volatile.to(`avatar3d:${payload.convoId}`).emit('avatar3d:peer_speak', {
        userId: payload.userId || socket.data.a3dUserId,
        rms: Number(payload.rms || 0),
        viseme: payload.viseme || 'aa'
      });
    });

    socket.on('avatar3d:leave', (payload) => {
      if (!payload?.convoId) return;
      const room = `avatar3d:${payload.convoId}`;
      socket.to(room).emit('avatar3d:peer_left', { userId: payload.userId || socket.data.a3dUserId });
      socket.leave(room);
    });

    socket.on('disconnect', () => {
      if (socket.data.a3dRoom) {
        socket.to(socket.data.a3dRoom).emit('avatar3d:peer_left', { userId: socket.data.a3dUserId });
      }
    });
  });
};
