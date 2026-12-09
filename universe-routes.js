module.exports = function registerUniverseRoutes(app, supabaseAdmin, getAuthUser, io) {
  app.get('/fields-universe.js', (req, res) => {
    res.sendFile(__dirname + '/fields-universe.js');
  });

  // 1. Discover Universe & 2075 Public Field Stream
  app.get('/api/universe/discover', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const { data: universes } = await supabaseAdmin.from('fields').select('*').order('member_count', { ascending: false });
      const { data: myMemberships } = await supabaseAdmin.from('field_members').select('field_id, role').eq('user_id', user.id);
      const { data: publicPosts } = await supabaseAdmin.from('field_posts').select('*').eq('scope', 'public_field').order('created_at', { ascending: false }).limit(60);

      const univMap = new Map((universes || []).map((u) => [u.id, u]));
      const enrichedPosts = (publicPosts || []).map((p) => ({ ...p, universe: univMap.get(p.field_id) || null }));

      res.json({ universes: universes || [], myMemberships: myMemberships || [], publicPosts: enrichedPosts });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 2. Launch a Bespoke VIP Universe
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
          accent_color: accent_color || '#38bdf8',
          theme_preset: theme_preset || 'cyber_aqua',
          is_paid: Boolean(is_paid),
          price_label: is_paid ? (price_label || '$19/mo VIP') : 'Open VIP Access',
          creator_id: user.id,
          member_count: 1
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      await supabaseAdmin.from('field_members').insert([{ field_id: univ.id, user_id: user.id, role: 'owner' }]);
      res.json(univ);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 3. Join a Universe as Citizen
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

  // 4. Enter VIP Universe World
  app.get('/api/fields/:fieldId/room', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const { data: field } = await supabaseAdmin.from('fields').select('*').eq('id', req.params.fieldId).single();
      const { data: myMem } = await supabaseAdmin.from('field_members').select('role').eq('field_id', req.params.fieldId).eq('user_id', user.id).single();
      const { data: posts } = await supabaseAdmin.from('field_posts').select('*').eq('field_id', req.params.fieldId).order('created_at', { ascending: false }).limit(80);
      const { data: memRows } = await supabaseAdmin.from('field_members').select('user_id, role').eq('field_id', req.params.fieldId).limit(80);

      const uids = (memRows || []).map((m) => m.user_id);
      const { data: profiles } = uids.length ? await supabaseAdmin.from('profiles').select('id, display_name, avatar_url, bio').in('id', uids) : { data: [] };
      const { data: privs } = uids.length ? await supabaseAdmin.from('user_privacy_settings').select('user_id, allow_field_dm').in('user_id', uids) : { data: [] };

      const roleMap = new Map((memRows || []).map((m) => [m.user_id, m.role]));
      const privMap = new Map((privs || []).map((p) => [p.user_id, Boolean(p.allow_field_dm)]));
      const members = (profiles || []).map((p) => ({ ...p, role: roleMap.get(p.id) || 'citizen', allow_field_dm: privMap.get(p.id) || false }));

      res.json({ field, myRole: myMem?.role || null, posts: posts || [], members });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 5. Publish to Public Field or VIP Universe
  app.post('/api/fields/:fieldId/posts', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const { data: mem } = await supabaseAdmin.from('field_members').select('role').eq('field_id', req.params.fieldId).eq('user_id', user.id).single();
      const role = mem?.role || 'citizen';
      const { scope, media_type, media_url, content, tag, portal_cta, is_early_access, author_name, author_avatar } = req.body;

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

  // 6. Spark & Amplify Engagement
  app.post('/api/field-posts/:postId/engage', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const col = req.body.action === 'repost' ? 'reposts_count' : 'sparks_count';
      const { data: post } = await supabaseAdmin.from('field_posts').select(col).eq('id', req.params.postId).single();
      const nextVal = Number(post?.[col] || 0) + 1;
      await supabaseAdmin.from('field_posts').update({ [col]: nextVal }).eq('id', req.params.postId);
      res.json({ [col]: nextVal });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 7. Post Comments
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
      const { content, author_name, author_role } = req.body;
      if (!content?.trim()) return res.status(400).json({ error: 'Comment required' });
      const { data, error } = await supabaseAdmin.from('field_post_comments').insert([{ post_id: req.params.postId, author_id: user.id, author_name: author_name || 'Explorer', author_role: author_role || 'citizen', content: content.trim() }]).select().single();
      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 8. Owner Only: Customize Theme, Pricing, or Go Live
  app.patch('/api/fields/:fieldId', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { data: field } = await supabaseAdmin.from('fields').select('creator_id').eq('id', req.params.fieldId).single();
      if (!field || field.creator_id !== user.id) return res.status(403).json({ error: 'Only the Universe Architect can customize or go live' });

      const allowed = {};
      ['name', 'tagline', 'category', 'theme_preset', 'accent_color', 'is_paid', 'price_label', 'is_live', 'live_title'].forEach((k) => {
        if (req.body[k] !== undefined) allowed[k] = req.body[k];
      });
      const { data: updated, error } = await supabaseAdmin.from('fields').update(allowed).eq('id', req.params.fieldId).select().single();
      if (error) return res.status(500).json({ error: error.message });
      res.json(updated);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 9. Owner Only: Assign Sub-Creators
  app.patch('/api/fields/:fieldId/members/:targetUid', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { data: field } = await supabaseAdmin.from('fields').select('creator_id').eq('id', req.params.fieldId).single();
      if (!field || field.creator_id !== user.id) return res.status(403).json({ error: 'Only the Universe Architect can assign Sub-Creator roles' });

      const { role } = req.body;
      if (!['sub_creator', 'citizen'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
      await supabaseAdmin.from('field_members').update({ role }).eq('field_id', req.params.fieldId).eq('user_id', req.params.targetUid).neq('role', 'owner');
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
};
