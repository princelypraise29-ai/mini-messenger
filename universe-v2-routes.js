module.exports = function registerUniverseV2Routes(app, supabaseAdmin, getAuthUser, io) {
  function computeRank(role, xp) {
    if (role === 'owner') return { tier: 1, key: 'founder', label: '👑 Founder', color: '#fbbf24' };
    if (role === 'sub_creator' || role === 'governor') return { tier: 2, key: 'governor', label: '🛡️ Governor', color: '#38bdf8' };
    const pts = Number(xp || 0);
    if (pts >= 500) return { tier: 3, key: 'luminary', label: '💎 Luminary', color: '#c084fc' };
    if (pts >= 150) return { tier: 4, key: 'vanguard', label: '🔥 Vanguard', color: '#f97316' };
    if (pts >= 30) return { tier: 5, key: 'rising', label: '⚡ Rising', color: '#34d399' };
    return { tier: 6, key: 'citizen', label: '🪐 Citizen', color: '#94a3b8' };
  }

  async function awardUniverseXp(fieldId, userId, delta) {
    if (!fieldId || !userId) return;
    try {
      const { data: mem } = await supabaseAdmin
        .from('field_members')
        .select('xp_points')
        .eq('field_id', fieldId)
        .eq('user_id', userId)
        .maybeSingle();
      if (mem) {
        const nextXp = Math.max(0, Number(mem.xp_points || 0) + delta);
        await supabaseAdmin
          .from('field_members')
          .update({ xp_points: nextXp })
          .eq('field_id', fieldId)
          .eq('user_id', userId);
      }
    } catch (_) {}
  }

  // 1. Upgraded 4-Zone Universe Room Loader with Hierarchical Rank Ladder
  app.get('/api/universe-v2/:fieldId/room', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const fieldId = req.params.fieldId;

      const [fieldRes, myMemRes, postsRes, memRowsRes, authUsersRes] = await Promise.all([
        supabaseAdmin.from('fields').select('*').eq('id', fieldId).single(),
        supabaseAdmin.from('field_members').select('*').eq('field_id', fieldId).eq('user_id', user.id).maybeSingle(),
        supabaseAdmin.from('field_posts').select('*').eq('field_id', fieldId).order('created_at', { ascending: false }).limit(100),
        supabaseAdmin.from('field_members').select('*').eq('field_id', fieldId).limit(200),
        supabaseAdmin.auth.admin.listUsers({ perPage: 200 }).catch(() => ({ data: { users: [] } }))
      ]);

      const field = fieldRes.data;
      if (!field) return res.status(404).json({ error: 'Universe not found' });

      const userMap = new Map((authUsersRes?.data?.users || []).map((u) => [u.id, u]));
      const memRows = memRowsRes.data || [];

      const rankedMembers = memRows.map((m) => {
        const u = userMap.get(m.user_id);
        const meta = u?.user_metadata || {};
        const name = meta.full_name || meta.name || u?.email?.split('@')[0] || 'Citizen';
        const rank = computeRank(m.role, m.xp_points);
        return {
          id: m.user_id,
          display_name: name,
          avatar_url: meta.avatar_url || meta.picture || '',
          role: m.role || 'citizen',
          status: m.status || 'active',
          xp_points: Number(m.xp_points || 0),
          rank
        };
      }).sort((a, b) => (a.rank.tier - b.rank.tier) || (b.xp_points - a.xp_points));

      const rawPosts = postsRes.data || [];
      const postIds = rawPosts.map((p) => p.id);
      const { data: commentsData } = postIds.length
        ? await supabaseAdmin.from('field_post_comments').select('post_id').in('post_id', postIds)
        : { data: [] };

      const replyCounts = new Map();
      (commentsData || []).forEach((c) => replyCounts.set(c.post_id, (replyCounts.get(c.post_id) || 0) + 1));

      const postById = new Map(rawPosts.map((p) => [p.id, p]));
      const enrichedPosts = rawPosts.map((p) => ({
        ...p,
        replies_count: replyCounts.get(p.id) || 0,
        quotedPost: p.quoted_post_id ? (postById.get(p.quoted_post_id) || null) : null
      }));

      res.json({
        field,
        myMembership: myMemRes.data || null,
        posts: enrichedPosts,
        members: rankedMembers
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 2. Publish Post in Creator Pulse (Zone 1) or The Commons (Zone 2) + Award XP
  app.post('/api/universe-v2/:fieldId/posts', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const fieldId = req.params.fieldId;

      const { data: mem } = await supabaseAdmin
        .from('field_members')
        .select('role, status')
        .eq('field_id', fieldId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!mem) return res.status(403).json({ error: 'Join this Universe first' });
      if (mem.status === 'suspended' || mem.status === 'restricted') {
        return res.status(403).json({ error: `Your posting privileges are currently ${mem.status} by a Governor` });
      }

      const { scope, media_type, media_url, content, tag, is_early_access, event_meta, quoted_post_id } = req.body;
      const isLeader = mem.role === 'owner' || mem.role === 'sub_creator' || mem.role === 'governor';
      if (scope === 'creator_pulse' && !isLeader) {
        return res.status(403).json({ error: 'Only the Founder and Governors can publish in Creator Pulse' });
      }

      const meta = user.user_metadata || {};
      const displayName = meta.full_name || meta.name || user.email?.split('@')[0] || 'Member';
      const avatarUrl = meta.avatar_url || meta.picture || '';

      const { data: saved, error } = await supabaseAdmin
        .from('field_posts')
        .insert([{
          field_id: fieldId,
          author_id: user.id,
          author_name: displayName,
          author_avatar: avatarUrl,
          author_role: mem.role,
          scope: scope || 'commons',
          media_type: media_type || (media_url ? 'image' : 'text'),
          media_url: media_url || '',
          media_urls: media_url ? [media_url] : [],
          content: (content || '').trim(),
          tag: tag || '#General',
          is_early_access: Boolean(is_early_access && isLeader),
          event_meta: event_meta || null,
          quoted_post_id: quoted_post_id || null,
          sparks_count: 0,
          reposts_count: 0,
          views_count: 1
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      await awardUniverseXp(fieldId, user.id, 15);
      io.emit(`universe:post:${fieldId}`, saved);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  // 3. Forum Discussion Thread on Any Universe Post (Nested Replies & Quote-Comments)
  app.get('/api/universe-v2/posts/:postId/forum', async (req, res) => {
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

  app.post('/api/universe-v2/posts/:postId/forum', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const postId = req.params.postId;
      const { content, parent_comment_id, quoted_comment_text, quoted_author_name, field_id } = req.body;
      if (!content?.trim()) return res.status(400).json({ error: 'Comment required' });

      if (field_id) {
        const { data: mem } = await supabaseAdmin
          .from('field_members')
          .select('status')
          .eq('field_id', field_id)
          .eq('user_id', user.id)
          .maybeSingle();
        if (mem?.status === 'suspended') {
          return res.status(403).json({ error: 'You are suspended from commenting in this Universe' });
        }
      }

      const meta = user.user_metadata || {};
      const displayName = meta.full_name || meta.name || user.email?.split('@')[0] || 'Citizen';

      const { data: saved, error } = await supabaseAdmin
        .from('field_post_comments')
        .insert([{
          post_id: postId,
          author_id: user.id,
          author_name: displayName,
          content: content.trim(),
          parent_comment_id: parent_comment_id || null,
          quoted_comment_text: (quoted_comment_text || '').slice(0, 180),
          quoted_author_name: quoted_author_name || '',
          likes_count: 0
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      if (field_id) await awardUniverseXp(field_id, user.id, 8);
      io.emit(`universe:forum:${postId}`, saved);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/universe-v2/comments/:commentId/like', async (req, res) => {
    try {
      const { data: cur } = await supabaseAdmin
        .from('field_post_comments')
        .select('likes_count')
        .eq('id', req.params.commentId)
        .single();
      const nextLikes = Number(cur?.likes_count || 0) + 1;
      await supabaseAdmin.from('field_post_comments').update({ likes_count: nextLikes }).eq('id', req.params.commentId);
      res.json({ likes_count: nextLikes });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 4. Universe Governance Controls (Founder & Governor Autonomy)
  app.post('/api/universe-v2/:fieldId/govern', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { fieldId } = req.params;
      const { action, targetUserId, targetPostId } = req.body;

      const { data: actorMem } = await supabaseAdmin
        .from('field_members')
        .select('role')
        .eq('field_id', fieldId)
        .eq('user_id', user.id)
        .maybeSingle();

      const isFounder = actorMem?.role === 'owner';
      const isGovernor = isFounder || actorMem?.role === 'sub_creator' || actorMem?.role === 'governor';
      if (!isGovernor) return res.status(403).json({ error: 'Governor permissions required' });

      if (action === 'delete_post' && targetPostId) {
        await supabaseAdmin.from('field_posts').delete().eq('id', targetPostId).eq('field_id', fieldId);
        return res.json({ ok: true });
      }

      if (targetUserId) {
        if (action === 'promote_governor' && isFounder) {
          await supabaseAdmin.from('field_members').update({ role: 'sub_creator' }).eq('field_id', fieldId).eq('user_id', targetUserId);
        } else if (action === 'demote_citizen' && isFounder) {
          await supabaseAdmin.from('field_members').update({ role: 'citizen' }).eq('field_id', fieldId).eq('user_id', targetUserId);
        } else if (action === 'restrict') {
          await supabaseAdmin.from('field_members').update({ status: 'restricted' }).eq('field_id', fieldId).eq('user_id', targetUserId);
        } else if (action === 'suspend') {
          await supabaseAdmin.from('field_members').update({ status: 'suspended' }).eq('field_id', fieldId).eq('user_id', targetUserId);
        } else if (action === 'restore') {
          await supabaseAdmin.from('field_members').update({ status: 'active' }).eq('field_id', fieldId).eq('user_id', targetUserId);
        }
      }

      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
};
