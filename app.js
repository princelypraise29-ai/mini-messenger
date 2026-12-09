require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { createClient } = require('@supabase/supabase-js');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');

const app = express();
app.use(express.json({ limit: '10mb' }));

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

app.get('/api/config', (req, res) => {
  res.json({
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
    googleClientId: process.env.GOOGLE_CLIENT_ID || ''
  });
});

app.get('/gdrive-vault.js', (req, res) => {
  res.sendFile(__dirname + '/gdrive-vault.js');
});
app.get('/ui-polish-nav.js', (req, res) => {
  res.sendFile(__dirname + '/ui-polish-nav.js');
});
app.get('/status-dock.js', (req, res) => {
  res.sendFile(__dirname + '/status-dock.js');
});

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/index.html');
});

app.post('/api/upload', upload.single('media'), async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token || !req.file) {
      return res.status(400).json({ error: 'Missing file or token' });
    }

    const { data: { user } } = await supabaseAdmin.auth.getUser(token);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const mime = req.file.mimetype || '';
    const isAudio = mime.startsWith('audio/') || req.file.originalname.includes('voice');
    const isVideo = mime.startsWith('video/');
    const msgType = isAudio ? 'voice' : isVideo ? 'video' : 'image';

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'super-messenger',
          resource_type: isAudio || isVideo ? 'video' : 'image'
        },
        (err, uploaded) => (err ? reject(err) : resolve(uploaded))
      );
      stream.end(req.file.buffer);
    });

    const liteUrl = msgType === 'image'
      ? result.secure_url.replace('/upload/', '/upload/w_540,q_auto:good/')
      : result.secure_url;

    res.json({ url: result.secure_url, liteUrl, msgType });
  } catch (err) {
    console.error('Upload error:', err.message);
    res.status(500).json({ error: err.message || 'Upload failed' });
  }
});

/* Fetch all users + rich profile metadata + latest visible direct message */
app.get('/api/users', async (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const { data: { user }, error: authErr } = await supabaseAdmin.auth.getUser(token);
  if (authErr || !user) return res.status(401).json({ error: 'Invalid token' });

  const emailPrefix = user.email.split('@')[0];
  await supabaseAdmin.from('users').upsert({
    id: user.id,
    email: user.email,
    username: `${emailPrefix}_${user.id.slice(0, 4)}`,
    display_name: user.user_metadata?.full_name || emailPrefix,
    avatar_url: user.user_metadata?.avatar_url || ''
  }, { onConflict: 'id' });

  const { data: users } = await supabaseAdmin
    .from('users')
    .select('*');

  const userList = users || [];

  const { data: myMemberships } = await supabaseAdmin
    .from('conversation_members')
    .select('conversation_id, conversations!inner(type)')
    .eq('user_id', user.id)
    .eq('conversations.type', 'direct');

  const directConvoIds = (myMemberships || []).map((m) => m.conversation_id);
  const lastMsgByPeer = new Map();

  if (directConvoIds.length > 0) {
    const { data: peerMembers } = await supabaseAdmin
      .from('conversation_members')
      .select('conversation_id, user_id')
      .in('conversation_id', directConvoIds)
      .neq('user_id', user.id);

    const { data: recentMsgs } = await supabaseAdmin
      .from('messages')
      .select('id, conversation_id, sender_id, msg_type, content, status, deleted_for_everyone, created_at')
      .in('conversation_id', directConvoIds)
      .order('created_at', { ascending: false })
      .limit(300);

    const latestByConvo = new Map();
    for (const m of recentMsgs || []) {
      if (!latestByConvo.has(m.conversation_id)) {
        latestByConvo.set(m.conversation_id, m);
      }
    }

    for (const pm of peerMembers || []) {
      const msg = latestByConvo.get(pm.conversation_id);
      if (msg) {
        lastMsgByPeer.set(pm.user_id, msg);
      }
    }
  }

  const enriched = userList.map((u) => ({
    ...u,
    last_message: lastMsgByPeer.get(u.id) || null
  }));

  res.json(enriched);
});

/* Update current user's full profile (name, nickname, bio, description, quote, avatar, cover) */
app.patch('/api/profile', async (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  const { data: { user }, error: authErr } = await supabaseAdmin.auth.getUser(token);
  if (authErr || !user) return res.status(401).json({ error: 'Invalid token' });

  const {
    display_name,
    nickname,
    bio,
    description,
    favorite_quote,
    avatar_url,
    cover_url
  } = req.body || {};

  const patch = {};
  if (typeof display_name === 'string') patch.display_name = display_name.trim().slice(0, 80);
  if (typeof nickname === 'string') patch.nickname = nickname.trim().slice(0, 60);
  if (typeof bio === 'string') patch.bio = bio.trim().slice(0, 180);
  if (typeof description === 'string') patch.description = description.trim().slice(0, 500);
  if (typeof favorite_quote === 'string') patch.favorite_quote = favorite_quote.trim().slice(0, 240);
  if (typeof avatar_url === 'string') patch.avatar_url = avatar_url;
  if (typeof cover_url === 'string') patch.cover_url = cover_url;

  const { data, error } = await supabaseAdmin
    .from('users')
    .update(patch)
    .eq('id', user.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  io.emit('profile:updated', data);
  res.json({ profile: data });
});

app.post('/api/chat/direct', async (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const { targetUserId } = req.body;
  if (!token || !targetUserId) return res.status(400).json({ error: 'Missing data' });

  const { data: { user } } = await supabaseAdmin.auth.getUser(token);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  let convoId = null;

  const { data: myConvos } = await supabaseAdmin
    .from('conversation_members')
    .select('conversation_id')
    .eq('user_id', user.id);

  const myIds = (myConvos || []).map((c) => c.conversation_id);
  if (myIds.length > 0) {
    const { data: shared } = await supabaseAdmin
      .from('conversation_members')
      .select('conversation_id, conversations!inner(type)')
      .eq('user_id', targetUserId)
      .in('conversation_id', myIds)
      .eq('conversations.type', 'direct')
      .limit(1);

    if (shared && shared.length > 0) {
      convoId = shared[0].conversation_id;
    }
  }

  if (!convoId) {
    const { data: newConvo, error } = await supabaseAdmin
      .from('conversations')
      .insert({ type: 'direct', created_by: user.id })
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    convoId = newConvo.id;

    await supabaseAdmin.from('conversation_members').insert([
      { conversation_id: convoId, user_id: user.id, role: 'admin' },
      { conversation_id: convoId, user_id: targetUserId, role: 'member' }
    ]);
  }

  io.in(`user:${user.id}`).socketsJoin(`convo:${convoId}`);
  io.in(`user:${targetUserId}`).socketsJoin(`convo:${convoId}`);

  const { data: messages } = await supabaseAdmin
    .from('messages')
    .select('*')
    .eq('conversation_id', convoId)
    .order('created_at', { ascending: true });

  res.json({ conversationId: convoId, messages: messages || [] });
});

const onlineUsers = new Map();

io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !user) return next(new Error('Invalid session'));

  socket.user = user;
  next();
});

io.on('connection', async (socket) => {
  const userId = socket.user.id;
  socket.join(`user:${userId}`);

  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socket.id);
  await supabaseAdmin.from('users').update({ is_online: true }).eq('id', userId);
  io.emit('presence:update', { userId, isOnline: true });

  const { data: memberships } = await supabaseAdmin
    .from('conversation_members')
    .select('conversation_id')
    .eq('user_id', userId);

  if (memberships) {
    memberships.forEach((m) => socket.join(`convo:${m.conversation_id}`));
  }

  socket.on('message:send', async (payload, ack) => {
    const { data, error } = await supabaseAdmin
      .from('messages')
      .upsert({
        client_msg_id: payload.clientMsgId,
        conversation_id: payload.conversationId,
        sender_id: userId,
        reply_to_id: payload.replyToId || null,
        msg_type: payload.msgType || 'text',
        content: payload.content || '',
        media_url: payload.mediaUrl || null,
        media_lite_url: payload.mediaLiteUrl || null,
        is_forwarded: payload.isForwarded || false,
        is_view_once: payload.isViewOnce || false,
        unlock_at: payload.unlockAt || null,
        status: 'sent'
      }, { onConflict: 'client_msg_id' })
      .select()
      .single();

    if (error) return ack?.({ error: error.message });

    io.to(`convo:${payload.conversationId}`).emit('message:new', data);
    ack?.({ success: true, message: data });
  });

  socket.on('message:edit', async ({ messageId, conversationId, newContent }) => {
    const { data } = await supabaseAdmin
      .from('messages')
      .update({ content: newContent, is_edited: true })
      .eq('id', messageId)
      .eq('sender_id', userId)
      .select()
      .single();

    if (data) io.to(`convo:${conversationId}`).emit('message:updated', data);
  });

  /* Delete message:
     - scope: 'only_me' | 'both' | 'sender_own_only'
     - A user can delete another user's message from their own end ('only_me') without affecting the other user.
     - For a user's own message:
         * 'both': deletes on both ends (and removes row/placeholder cleanly)
         * 'only_me': hides from current user's end only
         * 'sender_own_only': removes the sender's own copy while keeping the delivered copy on the recipient's end if desired
  */
  socket.on('message:delete', async ({ messageId, conversationId, scope = 'both' }) => {
    const { data: msg } = await supabaseAdmin
      .from('messages')
      .select('*')
      .eq('id', messageId)
      .single();

    if (!msg) return;

    const isOwner = msg.sender_id === userId;

    if (!isOwner || scope === 'only_me') {
      socket.emit('message:hidden_for_user', { messageId, conversationId, userId });
      return;
    }

    if (scope === 'sender_own_only') {
      socket.emit('message:hidden_for_user', { messageId, conversationId, userId });
      return;
    }

    await supabaseAdmin
      .from('messages')
      .delete()
      .eq('id', messageId)
      .eq('sender_id', userId);

    io.to(`convo:${conversationId}`).emit('message:removed_for_everyone', {
      messageId,
      conversationId
    });
  });

  socket.on('message:react', ({ messageId, conversationId, emoji }) => {
    io.to(`convo:${conversationId}`).emit('message:reacted', {
      messageId,
      conversationId,
      userId,
      emoji
    });
  });

  socket.on('message:pin_state', ({ conversationId, pinnedIds }) => {
    io.to(`convo:${conversationId}`).emit('message:pin_state', {
      conversationId,
      pinnedIds: Array.isArray(pinnedIds) ? pinnedIds : []
    });
  });

  socket.on('message:outside_seen', async ({ conversationId }) => {
    if (!conversationId) return;
    await supabaseAdmin
      .from('messages')
      .update({ status: 'outside_seen' })
      .eq('conversation_id', conversationId)
      .neq('sender_id', userId)
      .eq('status', 'sent');

    socket.to(`convo:${conversationId}`).emit('messages:outside_seen', {
      conversationId,
      seenBy: userId
    });
  });

  socket.on('message:seen', async ({ conversationId }) => {
    if (!conversationId) return;
    await supabaseAdmin
      .from('messages')
      .update({ status: 'seen' })
      .eq('conversation_id', conversationId)
      .neq('sender_id', userId)
      .neq('status', 'seen');

    socket.to(`convo:${conversationId}`).emit('messages:seen', {
      conversationId,
      seenBy: userId
    });
  });

  socket.on('activity', ({ conversationId, state, handsFreeActive }) => {
    socket.to(`convo:${conversationId}`).emit('activity', {
      conversationId,
      userId,
      state,
      handsFreeActive: !!handsFreeActive
    });
  });

  socket.on('haptic:tap', ({ conversationId, effect }) => {
    socket.to(`convo:${conversationId}`).emit('haptic:tap', { conversationId, fromUserId: userId, effect });
  });

  socket.on('disconnect', async () => {
    const userSockets = onlineUsers.get(userId);
    if (userSockets) {
      userSockets.delete(socket.id);
      if (userSockets.size === 0) {
        onlineUsers.delete(userId);
        const lastSeen = new Date().toISOString();
        await supabaseAdmin.from('users').update({ is_online: false, last_seen: lastSeen }).eq('id', userId);
        io.emit('presence:update', { userId, isOnline: false, lastSeen });
      }
    }
  });
});

setInterval(async () => {
  await supabaseAdmin.from('statuses').delete().lt('expires_at', new Date().toISOString());
}, 60 * 1000);

const PORT = process.env.PORT || 3000;
// === STATUS UPDATES API (24-HOUR EPHEMERAL STORIES) ===
app.get('/api/statuses', async (req, res) => {
  try {
    const nowIso = new Date().toISOString();
    await supabaseAdmin.from('statuses').delete().lt('expires_at', nowIso);

    const { data, error } = await supabaseAdmin
      .from('statuses')
      .select('*')
      .gt('expires_at', nowIso)
      .order('created_at', { ascending: true });

    if (error) return res.status(500).json({ error: error.message });
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/statuses', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);
    if (authErr || !authData?.user) return res.status(401).json({ error: 'Invalid session' });

    const user = authData.user;
    const { type, text_content, bg_color, media_url, user_name, user_avatar } = req.body;

    const { data, error } = await supabaseAdmin
      .from('statuses')
      .insert([{
        user_id: user.id,
        user_name: user_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        user_avatar: user_avatar || user.user_metadata?.avatar_url || '',
        type: type || 'text',
        text_content: text_content || '',
        bg_color: bg_color || '#075e54',
        media_url: media_url || ''
      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    io.emit('status:new', data);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/statuses/:id/view', async (req, res) => {
  try {
    const { viewerId, viewerName } = req.body;
    if (!viewerId) return res.status(400).json({ error: 'Missing viewerId' });

    const { data: item } = await supabaseAdmin
      .from('statuses')
      .select('views, user_id')
      .eq('id', req.params.id)
      .single();

    if (!item || item.user_id === viewerId) return res.json({ ok: true });

    const views = Array.isArray(item.views) ? item.views : [];
    if (!views.some((v) => v.id === viewerId)) {
      views.push({ id: viewerId, name: viewerName || 'User', at: new Date().toISOString() });
      await supabaseAdmin.from('statuses').update({ views }).eq('id', req.params.id);
    }
    res.json({ ok: true, views });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// === PHASE 1-3: GROUPS, ACADEMY MODE & MULTI-SECTION RBAC ===
async function getAuthUser(req) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  return error ? null : data?.user || null;
}

app.get('/workspace-academy.js', (req, res) => {
  res.sendFile(__dirname + '/workspace-academy.js');
});

// List all groups the user belongs to (with sections & member role)
app.get('/api/groups', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: memberships } = await supabaseAdmin
      .from('group_members')
      .select('group_id, role, tier')
      .eq('user_id', user.id);

    const groupIds = (memberships || []).map((m) => m.group_id);
    if (!groupIds.length) return res.json([]);

    const { data: groups } = await supabaseAdmin
      .from('groups')
      .select('*')
      .in('id', groupIds)
      .order('created_at', { ascending: false });

    const { data: sections } = await supabaseAdmin
      .from('group_sections')
      .select('*')
      .in('group_id', groupIds)
      .order('position', { ascending: true });

    const roleMap = new Map((memberships || []).map((m) => [m.group_id, m]));
    const enriched = (groups || []).map((g) => ({
      ...g,
      myRole: roleMap.get(g.id)?.role || 'student',
      myTier: roleMap.get(g.id)?.tier || 'free',
      sections: (sections || []).filter((s) => s.group_id === g.id)
    }));

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create Parent Group + Auto-Create ONLY General Room
app.post('/api/groups', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { name, description, avatar_url, is_academy, learning_mode, slow_mode, memberIds } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Group name is required' });

    const { data: group, error: gErr } = await supabaseAdmin
      .from('groups')
      .insert([{
        name: name.trim(),
        description: (description || '').trim(),
        avatar_url: avatar_url || '',
        owner_id: user.id,
        is_academy: Boolean(is_academy),
        learning_mode: learning_mode || 'sequential',
        slow_mode: Number(slow_mode || 0)
      }])
      .select()
      .single();

    if (gErr) return res.status(500).json({ error: gErr.message });

    const uniqueMembers = new Set([user.id, ...(Array.isArray(memberIds) ? memberIds : [])]);
    const memberRows = [...uniqueMembers].map((uid) => ({
      group_id: group.id,
      user_id: uid,
      role: uid === user.id ? 'owner' : 'student',
      tier: uid === user.id ? 'premium' : 'free'
    }));
    await supabaseAdmin.from('group_members').insert(memberRows);

    // Only create General Room automatically; Admin adds custom sections via "+ Add Section"
    const { data: createdSections } = await supabaseAdmin
      .from('group_sections')
      .insert([{
        group_id: group.id,
        title: 'General Room',
        section_type: 'general',
        icon: 'chat',
        position: 0,
        access_level: 'all'
      }])
      .select();

    const fullGroup = { ...group, myRole: 'owner', myTier: 'premium', sections: createdSections || [] };
    uniqueMembers.forEach((uid) => io.emit(`group:refresh:${uid}`, fullGroup));
    res.json(fullGroup);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Update Group Name, Description, or Profile Picture
app.patch('/api/groups/:groupId', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem || !['owner', 'admin'].includes(mem.role)) {
      return res.status(403).json({ error: 'Owner or Admin permission required' });
    }

    const allowed = {};
    ['name', 'description', 'avatar_url', 'is_academy', 'learning_mode'].forEach((k) => {
      if (req.body[k] !== undefined) allowed[k] = req.body[k];
    });

    const { data: updated, error } = await supabaseAdmin
      .from('groups')
      .update(allowed)
      .eq('id', req.params.groupId)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Create a new section inside a group
app.post('/api/groups/:groupId/sections', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem || !['owner', 'admin', 'instructor'].includes(mem.role)) {
      return res.status(403).json({ error: 'Admin or Instructor permission required' });
    }

    const { title, section_type, access_level, position } = req.body;
    const { data: sec, error } = await supabaseAdmin
      .from('group_sections')
      .insert([{
        group_id: req.params.groupId,
        title: (title || 'New Section').trim(),
        section_type: section_type || 'general',
        access_level: access_level || 'all',
        position: Number(position ?? 99)
      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    io.emit(`group:sections_updated:${req.params.groupId}`, sec);
    res.json(sec);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Rename, Lock/Unlock, Change Permissions, or Reorder a section
app.patch('/api/groups/:groupId/sections/:sectionId', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem || !['owner', 'admin', 'instructor'].includes(mem.role)) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    const allowed = {};
    ['title', 'section_type', 'position', 'is_locked', 'access_level'].forEach((k) => {
      if (req.body[k] !== undefined) allowed[k] = req.body[k];
    });

    const { data: updated, error } = await supabaseAdmin
      .from('group_sections')
      .update(allowed)
      .eq('id', req.params.sectionId)
      .eq('group_id', req.params.groupId)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    io.emit(`group:sections_updated:${req.params.groupId}`, updated);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: Delete a section (protects General Room)
app.delete('/api/groups/:groupId/sections/:sectionId', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem || !['owner', 'admin'].includes(mem.role)) {
      return res.status(403).json({ error: 'Owner or Admin permission required' });
    }

    await supabaseAdmin
      .from('group_sections')
      .delete()
      .eq('id', req.params.sectionId)
      .eq('group_id', req.params.groupId);

    io.emit(`group:sections_updated:${req.params.groupId}`, { deleted: req.params.sectionId });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fetch messages in a section (Server-side RBAC check)
app.get('/api/groups/:groupId/sections/:sectionId/messages', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role, tier')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem) return res.status(403).json({ error: 'Not a member of this group' });

    const { data: sec } = await supabaseAdmin
      .from('group_sections')
      .select('*')
      .eq('id', req.params.sectionId)
      .single();

    if (!sec) return res.status(404).json({ error: 'Section not found' });

    const isStaff = ['owner', 'admin', 'instructor'].includes(mem.role);
    if (sec.access_level === 'instructors' && !isStaff) {
      return res.status(403).json({ error: 'Restricted to Instructors & Admins' });
    }
    if (sec.access_level === 'premium' && !isStaff && mem.tier !== 'premium') {
      return res.status(403).json({ error: 'Premium Membership required for this section' });
    }

    const { data: msgs } = await supabaseAdmin
      .from('section_messages')
      .select('*')
      .eq('section_id', req.params.sectionId)
      .order('created_at', { ascending: true });

    res.json({ section: sec, role: mem.role, messages: msgs || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Post message to a section (Enforces section lock & announcements rules)
app.post('/api/groups/:groupId/sections/:sectionId/messages', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem) return res.status(403).json({ error: 'Not a member' });

    const { data: sec } = await supabaseAdmin
      .from('group_sections')
      .select('*')
      .eq('id', req.params.sectionId)
      .single();

    const isStaff = ['owner', 'admin', 'instructor'].includes(mem.role);
    if ((sec?.is_locked || sec?.section_type === 'announcements') && !isStaff) {
      return res.status(403).json({ error: 'This section is locked to Admins/Instructors only' });
    }

    const { content, msg_type, media_url, sender_name } = req.body;
    const { data: saved, error } = await supabaseAdmin
      .from('section_messages')
      .insert([{
        group_id: req.params.groupId,
        section_id: req.params.sectionId,
        sender_id: user.id,
        sender_name: sender_name || user.user_metadata?.full_name || 'Member',
        sender_role: mem.role,
        msg_type: msg_type || 'text',
        content: content || '',
        media_url: media_url || ''
      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    io.emit(`section:msg:${req.params.sectionId}`, saved);
    res.json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// === PHASE 4: SYSTEME.IO-STYLE COURSE STUDIO & STUDENT CLASSROOM API ===
app.get('/course-studio.js', (req, res) => {
  res.sendFile(__dirname + '/course-studio.js');
});
  app.get('/luxury-spacing.css', (req, res) => {
  res.sendFile(__dirname + '/luxury-spacing.css');
});
// Get all lessons + student completion status for a Module section
app.get('/api/groups/:groupId/sections/:sectionId/lessons', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: lessons, error } = await supabaseAdmin
      .from('section_lessons')
      .select('*')
      .eq('group_id', req.params.groupId)
      .eq('section_id', req.params.sectionId)
      .order('position', { ascending: true });

    if (error) return res.status(500).json({ error: error.message });

    const lessonIds = (lessons || []).map((l) => l.id);
    let completedIds = [];
    if (lessonIds.length) {
      const { data: done } = await supabaseAdmin
        .from('lesson_completions')
        .select('lesson_id')
        .eq('user_id', user.id)
        .in('lesson_id', lessonIds);
      completedIds = (done || []).map((d) => d.lesson_id);
    }

    res.json({ lessons: lessons || [], completedIds });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Instructor/Admin: Create or Update a Lesson inside a Module
app.post('/api/groups/:groupId/sections/:sectionId/lessons', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem || !['owner', 'admin', 'instructor'].includes(mem.role)) {
      return res.status(403).json({ error: 'Instructor or Admin permission required' });
    }

    const { id, title, subtitle, video_url, body_html, font_family, materials, bonuses, position } = req.body;
    const payload = {
      group_id: req.params.groupId,
      section_id: req.params.sectionId,
      title: (title || 'Untitled Lesson').trim(),
      subtitle: (subtitle || '').trim(),
      video_url: video_url || '',
      body_html: body_html || '',
      font_family: font_family || 'Inter, system-ui, sans-serif',
      materials: Array.isArray(materials) ? materials : [],
      bonuses: Array.isArray(bonuses) ? bonuses : [],
      position: Number(position ?? 0)
    };

    const query = id
      ? supabaseAdmin.from('section_lessons').update(payload).eq('id', id).select().single()
      : supabaseAdmin.from('section_lessons').insert([payload]).select().single();

    const { data: saved, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    res.json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Student: Toggle Lesson Completion
app.post('/api/lessons/:lessonId/complete', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    await supabaseAdmin
      .from('lesson_completions')
      .upsert([{ lesson_id: req.params.lessonId, user_id: user.id }], { onConflict: 'lesson_id,user_id' });

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Student: Submit private feedback/review for a section (visible only to Admins/Instructors)
app.post('/api/groups/:groupId/sections/:sectionId/reviews', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { rating, feedback, lesson_id, student_name } = req.body;
    if (!feedback?.trim()) return res.status(400).json({ error: 'Feedback text is required' });

    const { data, error } = await supabaseAdmin
      .from('section_reviews')
      .insert([{
        group_id: req.params.groupId,
        section_id: req.params.sectionId,
        lesson_id: lesson_id || null,
        student_id: user.id,
        student_name: student_name || user.user_metadata?.full_name || 'Student',
        rating: Number(rating || 5),
        feedback: feedback.trim()
      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin/Instructor: View private student reviews for a section
app.get('/api/groups/:groupId/sections/:sectionId/reviews', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem || !['owner', 'admin', 'instructor'].includes(mem.role)) {
      return res.status(403).json({ error: 'Only Admins & Instructors can view section reviews' });
    }

    const { data, error } = await supabaseAdmin
      .from('section_reviews')
      .select('*')
      .eq('section_id', req.params.sectionId)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// === GROUP PROFILE, MEMBER ROLES, GOVERNANCE & STRICT DM PRIVACY ===
app.get('/group-profile.js', (req, res) => {
  res.sendFile(__dirname + '/group-profile.js');
});

// Full Group Profile: details, members (with DM privacy flags), shared media & links
app.get('/api/groups/:groupId/profile', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: myMem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!myMem) return res.status(403).json({ error: 'Private group: membership required' });

    const { data: group } = await supabaseAdmin
      .from('groups')
      .select('*')
      .eq('id', req.params.groupId)
      .single();

    const { data: members } = await supabaseAdmin
      .from('group_members')
      .select('user_id, role, tier, joined_at')
      .eq('group_id', req.params.groupId);

    const memberIds = (members || []).map((m) => m.user_id);
    const { data: profiles } = memberIds.length
      ? await supabaseAdmin.from('profiles').select('id, display_name, avatar_url, bio').in('id', memberIds)
      : { data: [] };

    const { data: privList } = memberIds.length
      ? await supabaseAdmin.from('user_privacy_settings').select('*').in('user_id', memberIds)
      : { data: [] };

    const profMap = new Map((profiles || []).map((p) => [p.id, p]));
    const privMap = new Map((privList || []).map((p) => [p.user_id, p]));

    const enrichedMembers = (members || []).map((m) => {
      const p = profMap.get(m.user_id) || {};
      const pr = privMap.get(m.user_id) || {};
      return {
        ...m,
        display_name: p.display_name || 'Member',
        avatar_url: p.avatar_url || '',
        bio: p.bio || '',
        allow_group_dm: Boolean(pr.allow_group_dm),
        allow_universe_dm: Boolean(pr.allow_universe_dm),
        allow_field_dm: Boolean(pr.allow_field_dm)
      };
    });

    const { data: msgs } = await supabaseAdmin
      .from('section_messages')
      .select('id, msg_type, content, media_url, sender_name, created_at')
      .eq('group_id', req.params.groupId)
      .order('created_at', { ascending: false })
      .limit(150);

    const media = (msgs || []).filter((m) => m.media_url);
    const links = (msgs || [])
      .filter((m) => /https?:\/\/[^\s]+/i.test(m.content || ''))
      .map((m) => ({
        id: m.id,
        url: (m.content.match(/https?:\/\/[^\s]+/i) || [''])[0],
        sender_name: m.sender_name,
        created_at: m.created_at
      }));

    res.json({ group, myRole: myMem.role, members: enrichedMembers, media, links });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin Only: Add new members to group
app.post('/api/groups/:groupId/members', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem || !['owner', 'admin'].includes(mem.role)) {
      return res.status(403).json({ error: 'Only Admins can add members' });
    }

    const ids = Array.isArray(req.body.userIds) ? req.body.userIds : [];
    const rows = ids.map((uid) => ({ group_id: req.params.groupId, user_id: uid, role: 'student', tier: 'free' }));
    if (rows.length) {
      await supabaseAdmin.from('group_members').upsert(rows, { onConflict: 'group_id,user_id' });
      ids.forEach((uid) => io.emit(`group:refresh:${uid}`, { id: req.params.groupId }));
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin/Owner: Change member role (promote to admin/instructor or demote)
app.patch('/api/groups/:groupId/members/:targetUid', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem || !['owner', 'admin'].includes(mem.role)) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    const { role } = req.body;
    if (!['admin', 'instructor', 'student'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    await supabaseAdmin
      .from('group_members')
      .update({ role })
      .eq('group_id', req.params.groupId)
      .eq('user_id', req.params.targetUid)
      .neq('role', 'owner');

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Leave Group or Admin Remove Member
app.delete('/api/groups/:groupId/members/:targetUid', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const targetUid = req.params.targetUid;
    if (targetUid !== user.id) {
      const { data: mem } = await supabaseAdmin
        .from('group_members')
        .select('role')
        .eq('group_id', req.params.groupId)
        .eq('user_id', user.id)
        .single();
      if (!mem || !['owner', 'admin'].includes(mem.role)) {
        return res.status(403).json({ error: 'Admin permission required to remove members' });
      }
    }

    await supabaseAdmin
      .from('group_members')
      .delete()
      .eq('group_id', req.params.groupId)
      .eq('user_id', targetUid)
      .neq('role', 'owner');

    io.emit(`group:refresh:${targetUid}`, { deleted: req.params.groupId });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Owner Only: Transfer Group Ownership
app.post('/api/groups/:groupId/transfer', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { newOwnerId } = req.body;
    const { data: grp } = await supabaseAdmin.from('groups').select('owner_id').eq('id', req.params.groupId).single();
    if (!grp || grp.owner_id !== user.id) return res.status(403).json({ error: 'Only current Owner can transfer ownership' });

    await supabaseAdmin.from('groups').update({ owner_id: newOwnerId }).eq('id', req.params.groupId);
    await supabaseAdmin.from('group_members').update({ role: 'admin' }).eq('group_id', req.params.groupId).eq('user_id', user.id);
    await supabaseAdmin.from('group_members').update({ role: 'owner' }).eq('group_id', req.params.groupId).eq('user_id', newOwnerId);

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Owner Only: Permanently Delete Group
app.delete('/api/groups/:groupId', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: grp } = await supabaseAdmin.from('groups').select('owner_id').eq('id', req.params.groupId).single();
    if (!grp || grp.owner_id !== user.id) return res.status(403).json({ error: 'Only Owner can delete this group' });

    await supabaseAdmin.from('groups').delete().eq('id', req.params.groupId);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Report Group
app.post('/api/groups/:groupId/report', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    await supabaseAdmin.from('group_reports').insert([{
      group_id: req.params.groupId,
      reporter_id: user.id,
      reason: (req.body.reason || 'Reported by member').trim()
    }]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Strict User DM Privacy Settings (Group / Universe / Field)
app.get('/api/privacy/dm', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    const { data } = await supabaseAdmin.from('user_privacy_settings').select('*').eq('user_id', user.id).single();
    res.json(data || { allow_group_dm: false, allow_universe_dm: false, allow_field_dm: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/privacy/dm', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    const payload = {
      user_id: user.id,
      allow_group_dm: Boolean(req.body.allow_group_dm),
      allow_universe_dm: Boolean(req.body.allow_universe_dm),
      allow_field_dm: Boolean(req.body.allow_field_dm),
      updated_at: new Date().toISOString()
    };
    await supabaseAdmin.from('user_privacy_settings').upsert([payload], { onConflict: 'user_id' });
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Server-side verification before starting a DM from Group / Universe / Field
app.post('/api/privacy/can-dm', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    const { targetUserId, source } = req.body; // source: 'group' | 'universe' | 'field'
    const { data: priv } = await supabaseAdmin.from('user_privacy_settings').select('*').eq('user_id', targetUserId).single();
    const fieldMap = { group: 'allow_group_dm', universe: 'allow_universe_dm', field: 'allow_field_dm' };
    const allowed = Boolean(priv && priv[fieldMap[source] || 'allow_group_dm']);
    res.json({ allowed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get('/gdrive-vault.js', (req, res) => {
  res.sendFile(__dirname + '/gdrive-vault.js');
});
// === PHASE 5: 2075 FIELD DISCOVERY STREAM & BESPOKE VIP UNIVERSES ===
app.get('/fields-universe.js', (req, res) => {
  res.sendFile(__dirname + '/fields-universe.js');
});

// 1. Public Field Stream + Universes Directory (Ranked by Neural Affinity & Velocity)
app.get('/api/universe/discover', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: universes } = await supabaseAdmin
      .from('fields')
      .select('*')
      .order('member_count', { ascending: false });

    const { data: myMemberships } = await supabaseAdmin
      .from('field_members')
      .select('field_id, role')
      .eq('user_id', user.id);

    const { data: publicPosts } = await supabaseAdmin
      .from('field_posts')
      .select('*')
      .eq('scope', 'public_field')
      .order('created_at', { ascending: false })
      .limit(60);

    const univMap = new Map((universes || []).map((u) => [u.id, u]));
    const enrichedPosts = (publicPosts || []).map((p) => ({
      ...p,
      universe: univMap.get(p.field_id) || null
    }));

    res.json({
      universes: universes || [],
      myMemberships: myMemberships || [],
      publicPosts: enrichedPosts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Publish to Public Field OR VIP Universe (Enforces Hierarchy Permissions)
app.post('/api/fields/:fieldId/posts', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('field_members')
      .select('role')
      .eq('field_id', req.params.fieldId)
      .eq('user_id', user.id)
      .single();

    const role = mem?.role || 'citizen';
    const { scope, media_type, media_url, content, tag, portal_cta, is_early_access, author_name, author_avatar } = req.body;

    // Inside a VIP Universe, ordinary citizens can only post text or image
    if (scope === 'vip_universe' && role === 'citizen' && ['reel', 'video', 'live'].includes(media_type)) {
      return res.status(403).json({ error: 'Reels & Cinema Videos inside a Universe are reserved for Verified Creators & Sub-Creators.' });
    }

    const { data: saved, error } = await supabaseAdmin
      .from('field_posts')
      .insert([{
        field_id: req.params.fieldId,
        author_id: user.id,
        author_name: author_name || user.user_metadata?.full_name || 'Explorer',
        author_avatar: author_avatar || '',
        author_role: role,
        scope: scope || 'public_field',
        media_type: media_type || 'text',
        media_url: media_url || '',
        content: (content || '').trim(),
        tag: tag || 'Insight',
        portal_cta: ['owner', 'sub_creator'].includes(role) ? (portal_cta || '').trim() : '',
        is_early_access: Boolean(is_early_access && ['owner', 'sub_creator'].includes(role))
      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    io.emit(`field:post:${req.params.fieldId}`, saved);
    res.json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Spark (React) or Amplify (Repost) a Field/Universe Post
app.post('/api/field-posts/:postId/engage', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    const { action } = req.body; // 'spark' | 'repost'
    const col = action === 'repost' ? 'reposts_count' : 'sparks_count';

    const { data: post } = await supabaseAdmin.from('field_posts').select(col).eq('id', req.params.postId).single();
    const nextVal = Number(post?.[col] || 0) + 1;
    await supabaseAdmin.from('field_posts').update({ [col]: nextVal }).eq('id', req.params.postId);
    res.json({ [col]: nextVal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Comments on Field / Universe Posts
app.get('/api/field-posts/:postId/comments', async (req, res) => {
  try {
    const { data } = await supabaseAdmin
      .from('field_post_comments')
      .select('*')
      .eq('post_id', req.params.postId)
      .order('created_at', { ascending: true });
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/field-posts/:postId/comments', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    const { content, author_name, author_role } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Comment required' });

    const { data, error } = await supabaseAdmin
      .from('field_post_comments')
      .insert([{
        post_id: req.params.postId,
        author_id: user.id,
        author_name: author_name || 'Explorer',
        author_role: author_role || 'citizen',
        content: content.trim()
      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// 5. Launch a Bespoke VIP Universe
app.post('/api/fields', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { name, category, tagline, accent_color, theme_preset, is_paid, price_label } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Universe name is required' });

    const { data: univ, error } = await supabaseAdmin
      .from('fields')
      .insert([{
        name: name.trim(),
        category: (category || 'AI & Future').trim(),
        tagline: (tagline || '').trim(),
        accent_color: accent_color || '#38a1b6',
        theme_preset: theme_preset || 'cyber_aqua',
        is_paid: Boolean(is_paid),
        price_label: is_paid ? (price_label || '$19/mo VIP') : 'Open VIP Access',
        creator_id: user.id,
        member_count: 1
      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    await supabaseAdmin
      .from('field_members')
      .insert([{ field_id: univ.id, user_id: user.id, role: 'owner' }]);

    res.json(univ);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Join a Universe as Citizen
app.post('/api/fields/:fieldId/join', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    await supabaseAdmin
      .from('field_members')
      .upsert([{ field_id: req.params.fieldId, user_id: user.id, role: 'citizen' }], { onConflict: 'field_id,user_id', ignoreDuplicates: true });

    const { count } = await supabaseAdmin
      .from('field_members')
      .select('*', { count: 'exact', head: true })
      .eq('field_id', req.params.fieldId);

    await supabaseAdmin.from('fields').update({ member_count: count || 1 }).eq('id', req.params.fieldId);
    res.json({ ok: true, member_count: count || 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Enter VIP Universe Room (Loads Universe Theme, VIP Posts, Citizens & Role)
app.get('/api/fields/:fieldId/room', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: field } = await supabaseAdmin.from('fields').select('*').eq('id', req.params.fieldId).single();
    const { data: myMem } = await supabaseAdmin
      .from('field_members')
      .select('role')
      .eq('field_id', req.params.fieldId)
      .eq('user_id', user.id)
      .single();

    const { data: posts } = await supabaseAdmin
      .from('field_posts')
      .select('*')
      .eq('field_id', req.params.fieldId)
      .order('created_at', { ascending: false })
      .limit(80);

    const { data: memRows } = await supabaseAdmin
      .from('field_members')
      .select('user_id, role')
      .eq('field_id', req.params.fieldId)
      .limit(80);

    const uids = (memRows || []).map((m) => m.user_id);
    const { data: profiles } = uids.length
      ? await supabaseAdmin.from('profiles').select('id, display_name, avatar_url, bio').in('id', uids)
      : { data: [] };

    const { data: privs } = uids.length
      ? await supabaseAdmin.from('user_privacy_settings').select('user_id, allow_field_dm').in('user_id', uids)
      : { data: [] };

    const roleMap = new Map((memRows || []).map((m) => [m.user_id, m.role]));
    const privMap = new Map((privs || []).map((p) => [p.user_id, Boolean(p.allow_field_dm)]));

    const members = (profiles || []).map((p) => ({
      ...p,
      role: roleMap.get(p.id) || 'citizen',
      allow_field_dm: privMap.get(p.id) || false
    }));

    res.json({ field, myRole: myMem?.role || null, posts: posts || [], members });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Owner Only: Customize Universe Theme, Pricing, or Start/Stop Live Broadcast
app.patch('/api/fields/:fieldId', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: field } = await supabaseAdmin.from('fields').select('creator_id').eq('id', req.params.fieldId).single();
    if (!field || field.creator_id !== user.id) {
      return res.status(403).json({ error: 'Only the Universe Architect (Owner) can customize or go live' });
    }

    const allowed = {};
    ['name', 'tagline', 'category', 'theme_preset', 'accent_color', 'is_paid', 'price_label', 'is_live', 'live_title'].forEach((k) => {
      if (req.body[k] !== undefined) allowed[k] = req.body[k];
    });

    const { data: updated, error } = await supabaseAdmin
      .from('fields')
      .update(allowed)
      .eq('id', req.params.fieldId)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Owner Only: Authorize or Demote Sub-Creators inside a Universe
app.patch('/api/fields/:fieldId/members/:targetUid', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: field } = await supabaseAdmin.from('fields').select('creator_id').eq('id', req.params.fieldId).single();
    if (!field || field.creator_id !== user.id) {
      return res.status(403).json({ error: 'Only the Universe Architect can assign Sub-Creator roles' });
    }

    const { role } = req.body; // 'sub_creator' | 'citizen'
    if (!['sub_creator', 'citizen'].includes(role)) return res.status(400).json({ error: 'Invalid role' });

    await supabaseAdmin
      .from('field_members')
      .update({ role })
      .eq('field_id', req.params.fieldId)
      .eq('user_id', req.params.targetUid)
      .neq('role', 'owner');

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    await supabaseAdmin
      .from('field_members')
      .insert([{ field_id: field.id, user_id: user.id }]);

    res.json(field);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Join a Field
app.post('/api/fields/:fieldId/join', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    await supabaseAdmin
      .from('field_members')
      .upsert([{ field_id: req.params.fieldId, user_id: user.id }], { onConflict: 'field_id,user_id' });

    const { count } = await supabaseAdmin
      .from('field_members')
      .select('*', { count: 'exact', head: true })
      .eq('field_id', req.params.fieldId);

    await supabaseAdmin
      .from('fields')
      .update({ member_count: count || 1 })
      .eq('id', req.params.fieldId);

    res.json({ ok: true, member_count: count || 1 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Load Field Room: Posts & Members (with Strict Field DM Privacy Flags)
app.get('/api/fields/:fieldId/room', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: field } = await supabaseAdmin
      .from('fields')
      .select('*')
      .eq('id', req.params.fieldId)
      .single();

    const { data: posts } = await supabaseAdmin
      .from('field_posts')
      .select('*')
      .eq('field_id', req.params.fieldId)
      .order('created_at', { ascending: false })
      .limit(60);

    const { data: memRows } = await supabaseAdmin
      .from('field_members')
      .select('user_id')
      .eq('field_id', req.params.fieldId)
      .limit(50);

    const uids = (memRows || []).map((m) => m.user_id);
    const { data: profiles } = uids.length
      ? await supabaseAdmin.from('profiles').select('id, display_name, avatar_url, bio').in('id', uids)
      : { data: [] };

    const { data: privs } = uids.length
      ? await supabaseAdmin.from('user_privacy_settings').select('user_id, allow_field_dm').in('user_id', uids)
      : { data: [] };

    const privMap = new Map((privs || []).map((p) => [p.user_id, Boolean(p.allow_field_dm)]));
    const members = (profiles || []).map((p) => ({
      ...p,
      allow_field_dm: privMap.get(p.id) || false
    }));

    res.json({ field, posts: posts || [], members });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Publish a Post / Insight inside a Field Room
app.post('/api/fields/:fieldId/posts', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { content, tag, author_name, author_avatar } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Post content is required' });

    const { data: saved, error } = await supabaseAdmin
      .from('field_posts')
      .insert([{
        field_id: req.params.fieldId,
        author_id: user.id,
        author_name: author_name || 'Explorer',
        author_avatar: author_avatar || '',
        content: content.trim(),
        tag: tag || 'Insight'
      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    io.emit(`field:post:${req.params.fieldId}`, saved);
    res.json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Join a Public Academy from Discover Universe
app.post('/api/groups/:groupId/join-public', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: grp } = await supabaseAdmin.from('groups').select('id, is_public').eq('id', req.params.groupId).single();
    if (!grp || !grp.is_public) return res.status(403).json({ error: 'This group is private' });

    await supabaseAdmin
      .from('group_members')
      .upsert([{ group_id: grp.id, user_id: user.id, role: 'student', tier: 'free' }], { onConflict: 'group_id,user_id' });

    io.emit(`group:refresh:${user.id}`, { id: grp.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Admin: Update Group Settings (including Public Universe Listing)
app.patch('/api/groups/:groupId', async (req, res) => {
  try {
    const user = await getAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { data: mem } = await supabaseAdmin
      .from('group_members')
      .select('role')
      .eq('group_id', req.params.groupId)
      .eq('user_id', user.id)
      .single();

    if (!mem || !['owner', 'admin'].includes(mem.role)) {
      return res.status(403).json({ error: 'Owner or Admin permission required' });
    }

    const allowed = {};
    ['name', 'description', 'avatar_url', 'is_academy', 'learning_mode', 'is_paused', 'is_public'].forEach((k) => {
      if (req.body[k] !== undefined) allowed[k] = req.body[k];
    });

    const { data: updated, error } = await supabaseAdmin
      .from('groups')
      .update(allowed)
      .eq('id', req.params.groupId)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`Super Messenger server running on port ${PORT}`);
});
