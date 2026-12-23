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
app.get('/x-field-status.js', (req, res) => {
  res.sendFile(__dirname + '/x-field-status.js');
});
app.get('/user-wall-profile.js', (req, res) => {
  res.sendFile(__dirname + '/user-wall-profile.js');
});
app.get('/x-grade-ui.js', (req, res) => {
  res.sendFile(__dirname + '/x-grade-ui.js');
});
app.get('/x-thread-composer.js', (req, res) => {
  res.sendFile(__dirname + '/x-thread-composer.js');
});
app.get('/x-explore-notify.js', (req, res) => {
  res.sendFile(__dirname + '/x-explore-notify.js');
});
app.get('/x-living-posts.js', (req, res) => {
  res.sendFile(__dirname + '/x-living-posts.js');
});
app.get('/composer-media-tools.js', (req, res) => {
  res.sendFile(__dirname + '/composer-media-tools.js');
});
app.get('/podcast-player.js', (req, res) => {
  res.sendFile(__dirname + '/podcast-player.js');
});
app.get('/universe-hub.js', (req, res) => {
  res.sendFile(__dirname + '/universe-hub.js');
});
app.get('/universe-room.js', (req, res) => {
  res.sendFile(__dirname + '/universe-room.js');
});
app.get('/universe-economy.js', (req, res) => {
  res.sendFile(__dirname + '/universe-economy.js');
});
app.get('/webrtc-calls.js', (req, res) => {
  res.sendFile(__dirname + '/webrtc-calls.js');
});
app.get('/launch-flags.js', (req, res) => {
  res.sendFile(__dirname + '/launch-flags.js');
});
app.get('/auto-vn-engine.js', (req, res) => {
  res.sendFile(__dirname + '/auto-vn-engine.js');
});

app.get('/x-media-studio.js', (req, res) => {
  res.sendFile(__dirname + '/x-media-studio.js');
});

app.get('/dev-account-switcher.js', (req, res) => {
  res.sendFile(__dirname + '/dev-account-switcher.js');
});
app.get('/status-dock.js', (req, res) => {
  res.sendFile(__dirname + '/status-dock.js');
});
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/index.html');
});
app.get('/avatar-3d-studio.js', (req, res) => {
  res.sendFile(__dirname + '/avatar-3d-studio.js');
});
app.get('/avatar-3d-worlds.js', (req, res) => {
  res.sendFile(__dirname + '/avatar-3d-worlds.js');
});

const path = require('path');
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three/build')));
app.use('/vendor/addons', express.static(path.join(__dirname, 'node_modules/three/examples/jsm')));
const glbMemoryCache = new Map();
app.get('/api/avatar-3d/preset/:name', async (req, res) => {
  const rpmHost = ['models', 'readyplayer', 'me'].join('.');
  const ghHost = ['raw', 'githubusercontent', 'com'].join('.');
  const allowed = {
    amara: `https://${rpmHost}/64bfa1780e72c63d7c3934c2.glb`,
    marcus: `https://${rpmHost}/64bfa15f0e72c63d7c3934a6.glb`,
    fallback_f: `https://${ghHost}/mrdoob/three.js/dev/examples/models/gltf/Michelle.glb`,
    fallback_m: `https://${ghHost}/mrdoob/three.js/dev/examples/models/gltf/Xbot.glb`
  };

  const targetUrl = allowed[req.params.name] || allowed.amara;
  try {
    if (!glbMemoryCache.has(targetUrl)) {
      const resp = await fetch(targetUrl);
      if (!resp.ok) throw new Error('Model fetch failed');
      const buf = Buffer.from(await resp.arrayBuffer());
      glbMemoryCache.set(targetUrl, buf);
    }
    res.setHeader('Content-Type', 'model/gltf-binary');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(glbMemoryCache.get(targetUrl));
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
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
    const fname = (req.file.originalname || '').toLowerCase();
    const isAudio = mime.startsWith('audio/') || fname.includes('voice') || fname.endsWith('.webm') || fname.endsWith('.ogg') || fname.endsWith('.m4a');
    const isVideo = !isAudio && mime.startsWith('video/');
    const msgType = isAudio ? 'voice' : isVideo ? 'video' : 'image';

     const result = await new Promise((resolve, reject) => {
   const stream = cloudinary.uploader.upload_stream(
     {
       folder: 'super-messenger',
       resource_type: 'auto'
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
    const devUid = req.headers['x-dev-account'];
  if (devUid && devUid !== 'none') {
    const { data } = await supabaseAdmin.auth.admin.getUserById(devUid).catch(() => ({ data: { user: null } }));
    if (data?.user) return data.user;
  }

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
require('./universe-routes')(app, supabaseAdmin, getAuthUser, io);
const registerXEngineRoutes = require('./x-engine-routes');
registerXEngineRoutes(app, supabaseAdmin, getAuthUser, io);
const registerUniverseV2Routes = require('./universe-v2-routes');
registerUniverseV2Routes(app, supabaseAdmin, getAuthUser, io);
const registerUniverseEconomyRoutes = require('./universe-economy-routes');
registerUniverseEconomyRoutes(app, supabaseAdmin, getAuthUser, io);
const registerWebRtcCallRoutes = require('./webrtc-calls-routes');
registerWebRtcCallRoutes(app, supabaseAdmin, getAuthUser, io);

server.listen(PORT, () => {
  console.log(`Super Messenger server running on port ${PORT}`);
});
