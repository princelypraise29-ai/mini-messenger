const multer = require('multer');
const fieldUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 80 * 1024 * 1024 } });

module.exports = function registerUniverseRoutes(app, supabaseAdmin, getAuthUser, io) {
  app.get('/fields-universe.js', (req, res) => {
    res.sendFile(__dirname + '/fields-universe.js');
  });

  // Ensure Supabase Storage 'media' bucket exists & is public so video/photo uploads NEVER fail with "Bucket not found"
  async function ensureMediaBucket() {
    try {
      const { data: buckets } = await supabaseAdmin.storage.listBuckets();
      if (!buckets || !buckets.some((b) => b.name === 'media')) {
        await supabaseAdmin.storage.createBucket('media', { public: true });
      }
    } catch (_) {}
  }
  ensureMediaBucket();

  async function getRealUserProfile(user) {
    const meta = user.user_metadata || {};
    const fallbackName = meta.full_name || meta.name || user.email?.split('@')[0] || 'Member';
    return {
      id: user.id,
      display_name: fallbackName,
      username: (meta.username || fallbackName).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 15) || 'user',
      avatar_url: meta.avatar_url || meta.picture || ''
    };
  }

  // Dedicated Instant Video & Image Uploader (Auto-creates bucket + 80MB video limit)
  app.post('/api/field-upload', fieldUpload.single('file'), async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      if (!req.file) return res.status(400).json({ error: 'No file received' });

      await ensureMediaBucket();
      const ext = (req.file.originalname.split('.').pop() || 'mp4').toLowerCase();
      const path = `field/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

      const { error: upErr } = await supabaseAdmin.storage
        .from('media')
        .upload(path, req.file.buffer, { contentType: req.file.mimetype, upsert: true });

      if (!upErr) {
        const { data: pub } = supabaseAdmin.storage.from('media').getPublicUrl(path);
        return res.json({ url: pub.publicUrl });
      }

      if (req.file.size <= 4 * 1024 * 1024) {
        const b64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
        return res.json({ url: b64 });
      }
      res.status(500).json({ error: upErr.message });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 1. X Discovery Feed (Includes persistent followingIds & hiddenIds so Follow state never resets!)
  app.get('/api/universe/discover', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const meProfile = await getRealUserProfile(user);
      const [univRes, memRes, folRes, safetyRes, postsRes] = await Promise.all([
        supabaseAdmin.from('fields').select('*').order('member_count', { ascending: false }),
        supabaseAdmin.from('field_members').select('field_id, role').eq('user_id', user.id),
        supabaseAdmin.from('user_follows').select('following_id').eq('follower_id', user.id),
        supabaseAdmin.from('user_safety_actions').select('target_id, kind').eq('actor_id', user.id),
        supabaseAdmin.from('field_posts').select('*').eq('scope', 'public_field').order('created_at', { ascending: false }).limit(100)
      ]);

      const universes = univRes.data || [];
      const myMemberships = memRes.data || [];
      const followingIds = (folRes.data || []).map((f) => f.following_id);
      const followingSet = new Set(followingIds);
      const hiddenIds = new Set((safetyRes.data || []).filter((s) => ['block', 'mute_feed'].includes(s.kind)).map((s) => s.target_id));
      const joinedUnivSet = new Set(myMemberships.map((m) => m.field_id));

      // Filter out blocked or hidden-from-feed creators in real time
      const visiblePosts = (postsRes.data || []).filter((p) => !hiddenIds.has(p.author_id));
      const postIds = visiblePosts.map((p) => p.id);

      const [authUsersRes, reactionsRes, commentsRes] = await Promise.all([
        supabaseAdmin.auth.admin.listUsers({ perPage: 200 }).catch(() => ({ data: { users: [] } })),
        postIds.length ? supabaseAdmin.from('field_post_reactions').select('post_id, kind').eq('user_id', user.id).in('post_id', postIds) : { data: [] },
        postIds.length ? supabaseAdmin.from('field_post_comments').select('post_id').in('post_id', postIds) : { data: [] }
      ]);

      const profMap = new Map((authUsersRes?.data?.users || []).map((u) => {
        const m = u.user_metadata || {};
        const dName = m.full_name || m.name || u.email?.split('@')[0] || 'Member';
        return [u.id, { display_name: dName, username: dName.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 15), avatar_url: m.avatar_url || m.picture || '' }];
      }));

      const myLikes = (reactionsRes.data || []).filter((r) => r.kind === 'like').map((r) => r.post_id);
      const myReposts = (reactionsRes.data || []).filter((r) => r.kind === 'repost').map((r) => r.post_id);
      const replyCountMap = new Map();
      (commentsRes.data || []).forEach((c) => replyCountMap.set(c.post_id, (replyCountMap.get(c.post_id) || 0) + 1));

      const univMap = new Map(universes.map((u) => [u.id, u]));
      const postById = new Map(visiblePosts.map((p) => [p.id, p]));
      const now = Date.now();

      const enrichedPosts = visiblePosts.map((p) => {
        const realProf = profMap.get(p.author_id);
        const realName = realProf?.display_name || p.author_name || 'Member';
        const realHandle = realProf?.username || realName.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 15);

        let parentPost = null;
        if (p.repost_of_id && postById.has(p.repost_of_id)) {
          const orig = postById.get(p.repost_of_id);
          const origProf = profMap.get(orig.author_id);
          parentPost = {
            ...orig,
            author_name: origProf?.display_name || orig.author_name || 'Member',
            author_username: origProf?.username || 'user',
            author_avatar: origProf?.avatar_url || orig.author_avatar || ''
          };
        }

        const hoursOld = Math.max(0.1, (now - new Date(p.created_at).getTime()) / 3600000);
        const engagement = (Number(p.sparks_count || 0) * 3) + (Number(p.reposts_count || 0) * 5) + ((replyCountMap.get(p.id) || 0) * 4);
        const affinityBoost = (followingSet.has(p.author_id) ? 18 : 0) + (joinedUnivSet.has(p.field_id) ? 12 : 0) + (p.author_id === user.id ? 10 : 0);
        const algoScore = (engagement + affinityBoost + 10) / Math.pow(hoursOld + 2, 1.25);

        return {
          ...p,
          author_name: realName,
          author_username: realHandle,
          author_avatar: realProf?.avatar_url || p.author_avatar || '',
          views_count: Number(p.views_count || 1),
          replies_count: replyCountMap.get(p.id) || 0,
          universe: p.field_id ? (univMap.get(p.field_id) || null) : null,
          parentPost,
          _algoScore: algoScore
        };
      });

      const rankedForYou = [...enrichedPosts].sort((a, b) => b._algoScore - a._algoScore);

      res.json({
        meProfile,
        universes,
        myMemberships,
        followingIds,
        myLikes,
        myReposts,
        publicPosts: rankedForYou,
        chronologicalPosts: enrichedPosts
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  // 2. Publish X Post or Quote Repost
  async function handleCreateFieldPost(req, res) {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const meProf = await getRealUserProfile(user);
      const rawFieldId = req.params.fieldId || req.body.field_id || '';
      const hasUniverse = Boolean(rawFieldId && rawFieldId !== 'none');

      let role = 'member';
      if (hasUniverse) {
        const { data: mem } = await supabaseAdmin.from('field_members').select('role').eq('field_id', rawFieldId).eq('user_id', user.id).maybeSingle();
        role = mem?.role || 'citizen';
      }

      const { scope, media_type, media_url, media_urls, content, tag, portal_cta, is_early_access, repost_of_id } = req.body;
      const cleanUrls = Array.isArray(media_urls) ? media_urls.filter(Boolean) : (media_url ? [media_url] : []);

      const { data: saved, error } = await supabaseAdmin
        .from('field_posts')
        .insert([{
          field_id: hasUniverse ? rawFieldId : null,
          author_id: user.id,
          author_name: meProf.display_name,
          author_avatar: meProf.avatar_url,
          author_role: role,
          scope: scope || 'public_field',
          media_type: media_type || (cleanUrls.length ? 'image' : 'text'),
          media_url: cleanUrls[0] || '',
          media_urls: cleanUrls,
          content: (content || '').trim(),
          tag: tag || 'Field',
          portal_cta: hasUniverse ? (portal_cta || '').trim() : '',
          is_early_access: Boolean(hasUniverse && is_early_access && ['owner', 'sub_creator'].includes(role)),
          repost_of_id: repost_of_id || null,
          sparks_count: 0,
          reposts_count: 0,
          views_count: 1
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });

      const enriched = { ...saved, author_name: meProf.display_name, author_username: meProf.username, author_avatar: meProf.avatar_url, replies_count: 0 };
      if (hasUniverse) io.emit(`field:post:${rawFieldId}`, enriched);
      io.emit('field:global_post', enriched);
      res.json(enriched);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  app.post('/api/field-posts', handleCreateFieldPost);
  app.post('/api/fields/:fieldId/posts', handleCreateFieldPost);

  // 3. Real-Time Like, Repost & Unique View Counter
  app.post('/api/field-posts/:postId/engage', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const meProf = await getRealUserProfile(user);
      const postId = req.params.postId;
      const action = req.body.action;

      if (action === 'view') {
        const { error: vErr } = await supabaseAdmin.from('field_post_views').insert([{ post_id: postId, viewer_id: user.id }]);
        if (!vErr) {
          const { count } = await supabaseAdmin.from('field_post_views').select('*', { count: 'exact', head: true }).eq('post_id', postId);
          const nextViews = Math.max(1, count || 1);
          await supabaseAdmin.from('field_posts').update({ views_count: nextViews }).eq('id', postId);
          io.emit('field:post_engaged', { postId, col: 'views_count', count: nextViews });
          return res.json({ views_count: nextViews });
        }
        return res.json({ ok: true });
      }

      const kind = action === 'repost' ? 'repost' : 'like';
      const col = kind === 'repost' ? 'reposts_count' : 'sparks_count';

      const { data: existing } = await supabaseAdmin.from('field_post_reactions').select('post_id').eq('post_id', postId).eq('user_id', user.id).eq('kind', kind).maybeSingle();
      let active = false;
      if (existing) {
        await supabaseAdmin.from('field_post_reactions').delete().eq('post_id', postId).eq('user_id', user.id).eq('kind', kind);
        if (kind === 'repost') await supabaseAdmin.from('field_posts').delete().eq('repost_of_id', postId).eq('author_id', user.id).eq('content', '');
      } else {
        await supabaseAdmin.from('field_post_reactions').insert([{ post_id: postId, user_id: user.id, kind }]);
        active = true;
        if (kind === 'repost') {
          const { data: repRow } = await supabaseAdmin.from('field_posts').insert([{ author_id: user.id, author_name: meProf.display_name, author_avatar: meProf.avatar_url, scope: 'public_field', media_type: 'repost', content: '', repost_of_id: postId, reposted_by_name: meProf.display_name, views_count: 1 }]).select().single();
          if (repRow) io.emit('field:global_post', repRow);
        }
      }

      const { count } = await supabaseAdmin.from('field_post_reactions').select('*', { count: 'exact', head: true }).eq('post_id', postId).eq('kind', kind);
      const finalCount = count || 0;
      await supabaseAdmin.from('field_posts').update({ [col]: finalCount }).eq('id', postId);
      io.emit('field:post_engaged', { postId, col, count: finalCount });
      res.json({ [col]: finalCount, active });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 4. Real-Time Replies
  app.get('/api/field-posts/:postId/comments', async (req, res) => {
    try {
      const { data } = await supabaseAdmin.from('field_post_comments').select('*').eq('post_id', req.params.postId).order('created_at', { ascending: true });
      res.json(data || []);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/field-posts/:postId/comments', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const meProf = await getRealUserProfile(user);
      const { content } = req.body;
      if (!content?.trim()) return res.status(400).json({ error: 'Reply required' });

      const { data, error } = await supabaseAdmin.from('field_post_comments').insert([{ post_id: req.params.postId, author_id: user.id, author_name: meProf.display_name, content: content.trim() }]).select().single();
      if (error) return res.status(500).json({ error: error.message });

      const { count } = await supabaseAdmin.from('field_post_comments').select('*', { count: 'exact', head: true }).eq('post_id', req.params.postId);
      io.emit(`field:comment:${req.params.postId}`, data);
      io.emit('field:post_engaged', { postId: req.params.postId, col: 'replies_count', count: count || 1 });
      res.json({ comment: data, replies_count: count || 1 });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 5. Real-Time Persistent Follow / Unfollow (Verified DB write + live Socket broadcast)
  app.post('/api/users/:targetId/follow', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const targetId = req.params.targetId;
      if (!targetId || targetId === user.id) return res.status(400).json({ error: 'Cannot follow yourself' });

      const { data: existing } = await supabaseAdmin
        .from('user_follows')
        .select('follower_id')
        .eq('follower_id', user.id)
        .eq('following_id', targetId)
        .maybeSingle();

      let following = false;
      if (existing) {
        const { error: delErr } = await supabaseAdmin.from('user_follows').delete().eq('follower_id', user.id).eq('following_id', targetId);
        if (delErr) return res.status(500).json({ error: delErr.message });
      } else {
        const { error: insErr } = await supabaseAdmin.from('user_follows').insert([{ follower_id: user.id, following_id: targetId }]);
        if (insErr) return res.status(500).json({ error: insErr.message });
        following = true;
      }

      const { count } = await supabaseAdmin.from('user_follows').select('*', { count: 'exact', head: true }).eq('following_id', targetId);
      io.emit('user:follow_updated', { followerId: user.id, targetId, following, followersCount: count || 0 });
      res.json({ following, followersCount: count || 0 });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/users/following/ids', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { data } = await supabaseAdmin.from('user_follows').select('following_id').eq('follower_id', user.id);
      res.json((data || []).map((r) => r.following_id));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 6. Full User Wall, Hype, Privacy & Security Actions
  app.get('/api/users/:targetId/wall', async (req, res) => {
    try {
      const me = await getAuthUser(req);
      if (!me) return res.status(401).json({ error: 'Unauthorized' });
      const targetId = req.params.targetId;

      const { data: userLookup } = await supabaseAdmin.auth.admin.getUserById(targetId).catch(() => ({ data: { user: null } }));
      const targetUser = userLookup?.user;
      const meta = targetUser?.user_metadata || {};
      const displayName = meta.full_name || meta.name || targetUser?.email?.split('@')[0] || 'Member';
      const username = (meta.username || displayName).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 15) || 'user';

      const [followersRes, followingRes, hypesRes, isFolRes, isHypeRes, safetyRes, memRes, postsRes, privRes] = await Promise.all([
        supabaseAdmin.from('user_follows').select('*', { count: 'exact', head: true }).eq('following_id', targetId),
        supabaseAdmin.from('user_follows').select('*', { count: 'exact', head: true }).eq('follower_id', targetId),
        supabaseAdmin.from('user_hypes').select('*', { count: 'exact', head: true }).eq('to_user_id', targetId),
        supabaseAdmin.from('user_follows').select('follower_id').eq('follower_id', me.id).eq('following_id', targetId).maybeSingle(),
        supabaseAdmin.from('user_hypes').select('from_user_id').eq('from_user_id', me.id).eq('to_user_id', targetId).maybeSingle(),
        supabaseAdmin.from('user_safety_actions').select('kind').eq('actor_id', me.id).eq('target_id', targetId),
        supabaseAdmin.from('field_members').select('field_id, role').eq('user_id', targetId),
        supabaseAdmin.from('field_posts').select('*').eq('author_id', targetId).eq('scope', 'public_field').order('created_at', { ascending: false }).limit(80),
        supabaseAdmin.from('user_privacy_settings').select('*').eq('user_id', targetId).maybeSingle()
      ]);

      const fieldIds = (memRes.data || []).map((m) => m.field_id);
      const { data: univs } = fieldIds.length ? await supabaseAdmin.from('fields').select('*').in('id', fieldIds) : { data: [] };
      const roleMap = new Map((memRes.data || []).map((m) => [m.field_id, m.role]));
      const safetyKinds = new Set((safetyRes.data || []).map((s) => s.kind));
      const priv = privRes.data || {};

      res.json({
        profile: {
          id: targetId,
          display_name: displayName,
          username,
          avatar_url: meta.avatar_url || meta.picture || '',
          bio: meta.bio || priv.bio || 'Exploring Super Messenger',
          location: meta.location || '',
          joined_at: targetUser?.created_at || null,
          allow_dm: priv.allow_field_dm !== false
        },
        stats: {
          followers: followersRes.count || 0,
          following: followingRes.count || 0,
          hypes: hypesRes.count || 0,
          posts: (postsRes.data || []).length
        },
        viewerState: {
          isMe: me.id === targetId,
          isFollowing: Boolean(isFolRes.data),
          isHyped: Boolean(isHypeRes.data),
          isBlocked: safetyKinds.has('block'),
          isMutedFeed: safetyKinds.has('mute_feed'),
          isRestricted: safetyKinds.has('restrict')
        },
        universes: (univs || []).map((u) => ({ ...u, memberRole: roleMap.get(u.id) || 'citizen' })),
        posts: (postsRes.data || []).map((p) => ({ ...p, author_name: displayName, author_username: username, author_avatar: meta.avatar_url || meta.picture || '' }))
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/users/:targetId/hype', async (req, res) => {
    try {
      const me = await getAuthUser(req);
      if (!me) return res.status(401).json({ error: 'Unauthorized' });
      const targetId = req.params.targetId;
      const { data: existing } = await supabaseAdmin.from('user_hypes').select('from_user_id').eq('from_user_id', me.id).eq('to_user_id', targetId).maybeSingle();
      let hyped = false;
      if (existing) {
        await supabaseAdmin.from('user_hypes').delete().eq('from_user_id', me.id).eq('to_user_id', targetId);
      } else {
        await supabaseAdmin.from('user_hypes').insert([{ from_user_id: me.id, to_user_id: targetId }]);
        hyped = true;
      }
      const { count } = await supabaseAdmin.from('user_hypes').select('*', { count: 'exact', head: true }).eq('to_user_id', targetId);
      io.emit('user:hype_updated', { targetId, hypes: count || 0 });
      res.json({ hyped, hypes: count || 0 });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/users/:targetId/safety', async (req, res) => {
    try {
      const me = await getAuthUser(req);
      if (!me) return res.status(401).json({ error: 'Unauthorized' });
      const targetId = req.params.targetId;
      const { action, reason } = req.body;

      if (action === 'report') {
        await supabaseAdmin.from('user_reports').insert([{ reporter_id: me.id, target_id: targetId, reason: (reason || 'Reported from profile').trim() }]);
        return res.json({ reported: true });
      }
      if (!['block', 'mute_feed', 'restrict'].includes(action)) return res.status(400).json({ error: 'Invalid action' });

      const { data: existing } = await supabaseAdmin.from('user_safety_actions').select('actor_id').eq('actor_id', me.id).eq('target_id', targetId).eq('kind', action).maybeSingle();
      let active = false;
      if (existing) {
        await supabaseAdmin.from('user_safety_actions').delete().eq('actor_id', me.id).eq('target_id', targetId).eq('kind', action);
      } else {
        await supabaseAdmin.from('user_safety_actions').insert([{ actor_id: me.id, target_id: targetId, kind: action }]);
        active = true;
        if (action === 'block') {
          await supabaseAdmin.from('user_follows').delete().eq('follower_id', me.id).eq('following_id', targetId);
          await supabaseAdmin.from('user_follows').delete().eq('follower_id', targetId).eq('following_id', me.id);
        }
      }
      io.emit('user:safety_updated', { actorId: me.id, targetId, action, active });
      res.json({ active });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  // 7. Universes & Statuses
  app.post('/api/fields', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { name, category, tagline, accent_color, theme_preset, is_paid, price_label } = req.body;
      if (!name?.trim()) return res.status(400).json({ error: 'Universe name is required' });
      const { data: univ, error } = await supabaseAdmin.from('fields').insert([{ name: name.trim(), category: (category || 'General').trim(), tagline: (tagline || '').trim(), accent_color: accent_color || '#38bdf8', theme_preset: theme_preset || 'cyber_aqua', is_paid: Boolean(is_paid), price_label: is_paid ? (price_label || '$19/mo VIP') : 'Open VIP Access', creator_id: user.id, member_count: 1 }]).select().single();
      if (error) return res.status(500).json({ error: error.message });
      await supabaseAdmin.from('field_members').insert([{ field_id: univ.id, user_id: user.id, role: 'owner' }]);
      res.json(univ);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/fields/:fieldId/join', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      await supabaseAdmin.from('field_members').upsert([{ field_id: req.params.fieldId, user_id: user.id, role: 'citizen' }], { onConflict: 'field_id,user_id', ignoreDuplicates: true });
      const { count } = await supabaseAdmin.from('field_members').select('*', { count: 'exact', head: true }).eq('field_id', req.params.fieldId);
      await supabaseAdmin.from('fields').update({ member_count: count || 1 }).eq('id', req.params.fieldId);
      res.json({ ok: true, member_count: count || 1 });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/fields/:fieldId/room', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { data: field } = await supabaseAdmin.from('fields').select('*').eq('id', req.params.fieldId).single();
      const { data: myMem } = await supabaseAdmin.from('field_members').select('role').eq('field_id', req.params.fieldId).eq('user_id', user.id).maybeSingle();
      const { data: posts } = await supabaseAdmin.from('field_posts').select('*').eq('field_id', req.params.fieldId).order('created_at', { ascending: false }).limit(80);
      const { data: memRows } = await supabaseAdmin.from('field_members').select('user_id, role').eq('field_id', req.params.fieldId).limit(80);
      const { data: authUsersRes } = await supabaseAdmin.auth.admin.listUsers({ perPage: 200 }).catch(() => ({ data: { users: [] } }));
      const uids = (memRows || []).map((m) => m.user_id);
      const userMap = new Map((authUsersRes?.users || []).map((u) => [u.id, u]));
      const roleMap = new Map((memRows || []).map((m) => [m.user_id, m.role]));
      const members = uids.map((uid) => {
        const u = userMap.get(uid);
        const m = u?.user_metadata || {};
        return { id: uid, display_name: m.full_name || m.name || u?.email?.split('@')[0] || 'Citizen', avatar_url: m.avatar_url || m.picture || '', role: roleMap.get(uid) || 'citizen', allow_field_dm: true };
      });
      res.json({ field, myRole: myMem?.role || null, posts: posts || [], members });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/statuses', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const meProf = await getRealUserProfile(user);
      const { type, media_url, text_content, caption, bg_color, font_style, audio_url } = req.body;
      const { data, error } = await supabaseAdmin.from('statuses').insert([{ user_id: user.id, user_name: meProf.display_name, user_avatar: meProf.avatar_url, type: type || 'text', media_url: media_url || '', text_content: (text_content || '').trim(), caption: (caption || '').trim(), bg_color: bg_color || '#075e54', font_style: font_style || 'sans', audio_url: audio_url || '' }]).select().single();
      if (error) return res.status(500).json({ error: error.message });
      io.emit('status:new', data);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/statuses/:statusId', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      await supabaseAdmin.from('statuses').delete().eq('id', req.params.statusId).eq('user_id', user.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/statuses/:statusId/reply', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { ownerId, message, statusPreview } = req.body;
      if (!ownerId || !message?.trim()) return res.status(400).json({ error: 'Message required' });
      const convoId = [user.id, ownerId].sort().join('_');
      const fullText = `↪️ Replied to your status${statusPreview ? ` ("${statusPreview.slice(0, 40)}")` : ''}: ${message.trim()}`;
      const { data: msg, error } = await supabaseAdmin.from('messages').insert([{ convo_id: convoId, sender_id: user.id, receiver_id: ownerId, content: fullText, msg_type: 'text' }]).select().single();
      if (error) return res.status(500).json({ error: error.message });
      io.emit(`msg:${convoId}`, msg);
      io.emit(`notify:${ownerId}`, msg);
      res.json({ ok: true, msg });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
};
        const dotsMenu = $("uwp-dots-menu");
        $("uwp-dots-btn").onclick = e => {
          e.stopPropagation();
          dotsMenu.style.display = dotsMenu.style.display === "flex" ? "none" : "flex";
        };
        document.addEventListener("click", () => { if (dotsMenu) dotsMenu.style.display = "none"; }, { once: true });

        if ($("uwp-m-copy")) {
          $("uwp-m-copy").onclick = () => {
            navigator.clipboard?.writeText(`${location.origin}/?u=${profile.username}`);
            alert(`Copied @${profile.username} profile link!`);
          };
        }
        if ($("uwp-m-mute")) {
          $("uwp-m-mute").onclick = async () => {
            const res = await window.api(`/api/users/${targetUserId}/safety`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "mute_feed" }) });
            viewerState.isMutedFeed = res.active;
            renderWall();
          };
        }
        if ($("uwp-m-restrict")) {
          $("uwp-m-restrict").onclick = async () => {
            const res = await window.api(`/api/users/${targetUserId}/safety`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "restrict" }) });
            viewerState.isRestricted = res.active;
            renderWall();
          };
        }
        if ($("uwp-m-block")) {
          $("uwp-m-block").onclick = async () => {
            const res = await window.api(`/api/users/${targetUserId}/safety`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "block" }) });
            viewerState.isBlocked = res.active;
            if (res.active) viewerState.isFollowing = false;
            renderWall();
          };
        }
        if ($("uwp-m-report")) {
          $("uwp-m-report").onclick = async () => {
            const reason = prompt(`Why are you reporting ${profile.display_name}?`);
            if (!reason?.trim()) return;
            await window.api(`/api/users/${targetUserId}/safety`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "report", reason }) });
            alert("Report submitted and logged.");
          };
        }
