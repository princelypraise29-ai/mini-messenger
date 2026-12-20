module.exports = function registerAvatar3DRoutes(app, supabaseAdmin, getAuthUser, io) {
  // 1. Get or Save User's 3D Avatar DNA Configuration
  app.get('/api/avatar-3d/me', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const { data } = await supabaseAdmin
        .from('users')
        .select('id, display_name, avatar_config')
        .eq('id', user.id)
        .maybeSingle();

      res.json({
        userId: user.id,
        displayName: data?.display_name || user.user_metadata?.full_name || 'Me',
        avatarConfig: data?.avatar_config || {
          skin: '#c68642',
          hairStyle: 'fade',
          hairColor: '#111827',
          outfitColor: '#38bdf8',
          accessory: 'none',
          scene: 'rooftop'
        }
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/avatar-3d/save', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { avatarConfig } = req.body;
      if (!avatarConfig || typeof avatarConfig !== 'object') {
        return res.status(400).json({ error: 'Invalid avatar config' });
      }

      const { error } = await supabaseAdmin
        .from('users')
        .update({ avatar_config: avatarConfig })
        .eq('id', user.id);

      if (error) return res.status(500).json({ error: error.message });
      res.json({ ok: true, avatarConfig });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 2. Real-Time Dual-Avatar DM Presence, Emotes, Voice Lip-Sync & Scene Sync
  io.on('connection', (socket) => {
    socket.on('avatar3d:join', (payload) => {
      if (!payload?.convoId) return;
      const room = `avatar3d:${payload.convoId}`;
      socket.join(room);
      socket.to(room).emit('avatar3d:peer_joined', payload);
      if (payload.peerUserId) {
        io.to(`user:${payload.peerUserId}`).emit('avatar3d:invite', payload);
      }
    });

    socket.on('avatar3d:sync_state', (payload) => {
      if (!payload?.convoId) return;
      socket.to(`avatar3d:${payload.convoId}`).emit('avatar3d:peer_state', payload);
    });

    socket.on('avatar3d:emote', (payload) => {
      if (!payload?.convoId) return;
      socket.to(`avatar3d:${payload.convoId}`).emit('avatar3d:peer_emote', payload);
    });

    socket.on('avatar3d:speak', (payload) => {
      if (!payload?.convoId) return;
      socket.to(`avatar3d:${payload.convoId}`).emit('avatar3d:peer_speak', payload);
    });

    socket.on('avatar3d:bubble', (payload) => {
      if (!payload?.convoId) return;
      socket.to(`avatar3d:${payload.convoId}`).emit('avatar3d:peer_bubble', payload);
    });

    socket.on('avatar3d:scene', (payload) => {
      if (!payload?.convoId) return;
      socket.to(`avatar3d:${payload.convoId}`).emit('avatar3d:scene_changed', payload);
    });

    socket.on('avatar3d:leave', (payload) => {
      if (!payload?.convoId) return;
      const room = `avatar3d:${payload.convoId}`;
      socket.to(room).emit('avatar3d:peer_left', payload);
      socket.leave(room);
    });
  });
};
