module.exports = function registerWebRtcCallRoutes(app, supabaseAdmin, getAuthUser, io) {
  io.on('connection', (socket) => {
    socket.on('call:register', (uid) => {
      if (uid) socket.join(`user:${uid}`);
    });

    socket.on('call:invite', (payload) => {
      if (!payload?.toUserId) return;
      io.to(`user:${payload.toUserId}`).emit('call:incoming', payload);
    });

    socket.on('call:signal', (payload) => {
      if (!payload?.toUserId) return;
      io.to(`user:${payload.toUserId}`).emit('call:signal', payload);
    });

    socket.on('call:end', (payload) => {
      if (!payload?.toUserId) return;
      io.to(`user:${payload.toUserId}`).emit('call:ended', payload);
    });
  });

  app.post('/api/calls/log', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { caller_id, caller_name, caller_avatar, callee_id, callee_name, callee_avatar, call_type, status, duration_sec } = req.body;
      if (!caller_id || !callee_id) return res.status(400).json({ error: 'Missing participants' });

      const { data, error } = await supabaseAdmin
        .from('call_logs')
        .insert([{
          caller_id,
          caller_name: caller_name || 'Member',
          caller_avatar: caller_avatar || '',
          callee_id,
          callee_name: callee_name || 'Member',
          callee_avatar: callee_avatar || '',
          call_type: call_type === 'audio' ? 'audio' : 'video',
          status: status || 'completed',
          duration_sec: Number(duration_sec || 0)
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/calls/history', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const [logsRes, usersRes] = await Promise.all([
        supabaseAdmin
          .from('call_logs')
          .select('*')
          .or(`caller_id.eq.${user.id},callee_id.eq.${user.id}`)
          .order('created_at', { ascending: false })
          .limit(50),
        supabaseAdmin.auth.admin.listUsers({ perPage: 100 }).catch(() => ({ data: { users: [] } }))
      ]);

      const contacts = (usersRes?.data?.users || [])
        .filter((u) => u.id !== user.id)
        .map((u) => {
          const meta = u.user_metadata || {};
          return {
            id: u.id,
            name: meta.full_name || meta.name || u.email?.split('@')[0] || 'Member',
            avatar: meta.avatar_url || meta.picture || ''
          };
        });

      res.json({ meId: user.id, logs: logsRes.data || [], contacts });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
};
