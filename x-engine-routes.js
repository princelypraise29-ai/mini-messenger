module.exports = function registerXEngineRoutes(app, supabaseAdmin, getAuthUser, io) {
  async function getActorProfile(user) {
    const meta = user.user_metadata || {};
    const name = meta.full_name || meta.name || user.email?.split('@')[0] || 'Member';
    return {
      id: user.id,
      display_name: name,
      username: (meta.username || name).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 15) || 'user',
      avatar_url: meta.avatar_url || meta.picture || ''
    };
  }

  async function notifyUser({ recipientId, actor, kind, postId = null, previewText = '' }) {
    if (!recipientId || recipientId === actor.id) return;
    try {
      const { data } = await supabaseAdmin
        .from('user_notifications')
        .insert([{
          recipient_id: recipientId,
          actor_id: actor.id,
          actor_name: actor.display_name,
          actor_avatar: actor.avatar_url,
          kind,
          post_id: postId,
          preview_text: (previewText || '').slice(0, 120)
        }])
        .select()
        .single();
      if (data) io.emit(`x:notify:${recipientId}`, data);
    } catch (_) {}
  }

  // 1. Toggle Bookmark on Any Post
  app.post('/api/x/posts/:postId/bookmark', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const postId = req.params.postId;

      const { data: existing } = await supabaseAdmin
        .from('field_post_bookmarks')
        .select('post_id')
        .eq('user_id', user.id)
        .eq('post_id', postId)
        .maybeSingle();

      let bookmarked = false;
      if (existing) {
        await supabaseAdmin.from('field_post_bookmarks').delete().eq('user_id', user.id).eq('post_id', postId);
      } else {
        await supabaseAdmin.from('field_post_bookmarks').insert([{ user_id: user.id, post_id: postId }]);
        bookmarked = true;
      }

      const { count } = await supabaseAdmin
        .from('field_post_bookmarks')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', postId);

      const bookmarks_count = count || 0;
      await supabaseAdmin.from('field_posts').update({ bookmarks_count }).eq('id', postId);
      res.json({ bookmarked, bookmarks_count });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/x/bookmarks', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { data: rows } = await supabaseAdmin
        .from('field_post_bookmarks')
        .select('post_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const ids = (rows || []).map((r) => r.post_id);
      if (!ids.length) return res.json([]);
      const { data: posts } = await supabaseAdmin.from('field_posts').select('*').in('id', ids);
      res.json(posts || []);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 2. Vote on a Live Poll
  app.post('/api/x/posts/:postId/vote', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const postId = req.params.postId;
      const optionIndex = Number(req.body.optionIndex);

      const { data: post } = await supabaseAdmin.from('field_posts').select('poll_options').eq('id', postId).single();
      if (!post || !Array.isArray(post.poll_options)) return res.status(400).json({ error: 'No poll on this post' });

      await supabaseAdmin
        .from('field_poll_votes')
        .upsert([{ post_id: postId, user_id: user.id, option_index: optionIndex }], { onConflict: 'post_id,user_id' });

      const { data: allVotes } = await supabaseAdmin.from('field_poll_votes').select('option_index').eq('post_id', postId);
      const counts = post.poll_options.map(() => 0);
      (allVotes || []).forEach((v) => {
        if (counts[v.option_index] !== undefined) counts[v.option_index]++;
      });

      const updatedOptions = post.poll_options.map((opt, idx) => ({
        text: typeof opt === 'string' ? opt : opt.text,
        votes: counts[idx]
      }));

      await supabaseAdmin.from('field_posts').update({ poll_options: updatedOptions }).eq('id', postId);
      io.emit('x:poll_updated', { postId, poll_options: updatedOptions, totalVotes: (allVotes || []).length });
      res.json({ poll_options: updatedOptions, userVote: optionIndex, totalVotes: (allVotes || []).length });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 3. Publish Single Post or Multi-Post Thread (with Poll + Reply Policy)
  app.post('/api/x/threads', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const actor = await getActorProfile(user);
      const { items, reply_policy, field_id } = req.body;
      if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Thread items required' });

      const hasUniverse = Boolean(field_id && field_id !== 'none');
      const createdPosts = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const cleanUrls = Array.isArray(item.media_urls) ? item.media_urls.filter(Boolean) : [];
        const pollOptions = (i === 0 && Array.isArray(item.poll_options) && item.poll_options.filter(Boolean).length >= 2)
          ? item.poll_options.filter(Boolean).map((t) => ({ text: String(t).trim(), votes: 0 }))
          : null;

        const { data: saved, error } = await supabaseAdmin
          .from('field_posts')
          .insert([{
            field_id: hasUniverse ? field_id : null,
            author_id: user.id,
            author_name: actor.display_name,
            author_avatar: actor.avatar_url,
            author_role: 'member',
            scope: 'public_field',
            media_type: item.media_type || (cleanUrls.length ? 'image' : 'text'),
            media_url: cleanUrls[0] || '',
            media_urls: cleanUrls,
            content: (item.content || '').trim(),
            tag: items.length > 1 ? `Thread ${i + 1}/${items.length}` : 'Field',
            reply_policy: reply_policy || 'everyone',
            poll_options: pollOptions,
            views_count: 1
          }])
          .select()
          .single();

        if (error) return res.status(500).json({ error: error.message });
        createdPosts.push({ ...saved, author_username: actor.username, replies_count: 0 });
      }

      io.emit('field:global_post', createdPosts[0]);
      res.json({ ok: true, posts: createdPosts });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  // 4. Full Post Detail & Thread View (Enforces "Who can reply?")
  app.get('/api/x/posts/:postId/thread', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const postId = req.params.postId;

      const [postRes, commentsRes, bmRes, voteRes] = await Promise.all([
        supabaseAdmin.from('field_posts').select('*').eq('id', postId).single(),
        supabaseAdmin.from('field_post_comments').select('*').eq('post_id', postId).order('created_at', { ascending: true }),
        supabaseAdmin.from('field_post_bookmarks').select('post_id').eq('user_id', user.id).eq('post_id', postId).maybeSingle(),
        supabaseAdmin.from('field_poll_votes').select('option_index').eq('user_id', user.id).eq('post_id', postId).maybeSingle()
      ]);

      const post = postRes.data;
      if (!post) return res.status(404).json({ error: 'Post not found' });

      // Evaluate whether current viewer is permitted to reply under post.reply_policy
      let canReply = true;
      let replyLockReason = '';
      if (post.author_id !== user.id) {
        if (post.reply_policy === 'following') {
          const { data: fol } = await supabaseAdmin
            .from('user_follows')
            .select('follower_id')
            .eq('follower_id', post.author_id)
            .eq('following_id', user.id)
            .maybeSingle();
          if (!fol) {
            canReply = false;
            replyLockReason = `Only people ${post.author_name} follows can reply`;
          }
        } else if (post.reply_policy === 'mentioned') {
          const meProf = await getActorProfile(user);
          if (!String(post.content || '').toLowerCase().includes(`@${meProf.username}`)) {
            canReply = false;
            replyLockReason = `Only accounts mentioned by ${post.author_name} can reply`;
          }
        }
      }

      res.json({
        post,
        replies: commentsRes.data || [],
        isBookmarked: Boolean(bmRes.data),
        userPollVote: voteRes.data ? voteRes.data.option_index : null,
        canReply,
        replyLockReason
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 5. Pin / Delete Own Post
  app.post('/api/x/posts/:postId/pin', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const postId = req.params.postId;
      const { data: post } = await supabaseAdmin.from('field_posts').select('author_id, is_pinned').eq('id', postId).single();
      if (!post || post.author_id !== user.id) return res.status(403).json({ error: 'Not allowed' });

      const nextPin = !post.is_pinned;
      await supabaseAdmin.from('field_posts').update({ is_pinned: nextPin }).eq('id', postId);
      res.json({ is_pinned: nextPin });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/x/posts/:postId', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      await supabaseAdmin.from('field_posts').delete().eq('id', req.params.postId).eq('author_id', user.id);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 6. Real-Time Search & Trending #Hashtags
  app.get('/api/x/trending', async (req, res) => {
    try {
      const { data: posts } = await supabaseAdmin
        .from('field_posts')
        .select('content, sparks_count, reposts_count')
        .eq('scope', 'public_field')
        .order('created_at', { ascending: false })
        .limit(120);

      const tagScores = new Map();
      (posts || []).forEach((p) => {
        const matches = String(p.content || '').match(/#[a-zA-Z0-9_]{2,30}/g) || [];
        const weight = 1 + Number(p.sparks_count || 0) * 2 + Number(p.reposts_count || 0) * 3;
        matches.forEach((rawTag) => {
          const key = rawTag.toLowerCase();
          const cur = tagScores.get(key) || { tag: rawTag, posts: 0, score: 0 };
          cur.posts += 1;
          cur.score += weight;
          tagScores.set(key, cur);
        });
      });

      const trending = [...tagScores.values()].sort((a, b) => b.score - a.score).slice(0, 10);
      res.json(trending);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/x/search', async (req, res) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      if (!q) return res.json({ posts: [], universes: [] });

      const [postsRes, univRes] = await Promise.all([
        supabaseAdmin.from('field_posts').select('*').eq('scope', 'public_field').ilike('content', `%${q}%`).order('created_at', { ascending: false }).limit(40),
        supabaseAdmin.from('fields').select('*').ilike('name', `%${q}%`).limit(15)
      ]);

      res.json({ posts: postsRes.data || [], universes: univRes.data || [] });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 7. Live Activity & Notifications Hub
  app.get('/api/x/notifications', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { data } = await supabaseAdmin
        .from('user_notifications')
        .select('*')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);
      res.json(data || []);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/x/notifications/read', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      await supabaseAdmin.from('user_notifications').update({ is_read: true }).eq('recipient_id', user.id).eq('is_read', false);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  // 8. Living Action Posts (Create, Join/Check-In & Read State)
  app.post('/api/x/living-post', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const actor = await getActorProfile(user);
      const { content, action_type, title, subtitle, goal_target, currency_label } = req.body;
      if (!content?.trim() || !title?.trim()) return res.status(400).json({ error: 'Content and card title required' });

      const living_action = {
        type: action_type || 'rsvp', // 'rsvp' | 'challenge' | 'support'
        title: title.trim(),
        subtitle: (subtitle || '').trim(),
        goal_target: Number(goal_target || 0),
        currency_label: (currency_label || '₦1,000 / $2').trim(),
        count: 0
      };

      const { data: saved, error } = await supabaseAdmin
        .from('field_posts')
        .insert([{
          author_id: user.id,
          author_name: actor.display_name,
          author_avatar: actor.avatar_url,
          author_role: 'member',
          scope: 'public_field',
          media_type: 'living',
          content: content.trim(),
          tag: 'Living Post',
          living_action,
          views_count: 1
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      io.emit('field:global_post', saved);
      res.json(saved);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/x/posts/:postId/living', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const postId = req.params.postId;

      const [postRes, partRes, notesRes] = await Promise.all([
        supabaseAdmin.from('field_posts').select('living_action').eq('id', postId).single(),
        supabaseAdmin.from('field_living_participants').select('*').eq('post_id', postId),
        supabaseAdmin.from('field_context_notes').select('*').eq('post_id', postId).order('helpful_count', { ascending: false })
      ]);

      const participants = partRes.data || [];
      const mine = participants.find((p) => p.user_id === user.id) || null;
      res.json({
        living_action: postRes.data?.living_action || null,
        totalParticipants: participants.length,
        recentNames: participants.slice(0, 4).map((p) => p.user_name),
        myParticipation: mine,
        contextNotes: notesRes.data || []
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/x/posts/:postId/living/act', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const actor = await getActorProfile(user);
      const postId = req.params.postId;
      const { action_type, amount_label } = req.body;

      const { data: existing } = await supabaseAdmin
        .from('field_living_participants')
        .select('*')
        .eq('post_id', postId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing && action_type === 'challenge') {
        const nextDays = Number(existing.progress_count || 1) + 1;
        await supabaseAdmin
          .from('field_living_participants')
          .update({ progress_count: nextDays })
          .eq('post_id', postId)
          .eq('user_id', user.id);
      } else if (!existing) {
        await supabaseAdmin.from('field_living_participants').insert([{
          post_id: postId,
          user_id: user.id,
          user_name: actor.display_name,
          action_type: action_type || 'rsvp',
          progress_count: 1,
          amount_label: amount_label || ''
        }]);
      }

      const { count } = await supabaseAdmin
        .from('field_living_participants')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', postId);

      const { data: postRow } = await supabaseAdmin.from('field_posts').select('living_action').eq('id', postId).single();
      if (postRow?.living_action) {
        const updated = { ...postRow.living_action, count: count || 1 };
        await supabaseAdmin.from('field_posts').update({ living_action: updated }).eq('id', postId);
        io.emit('x:living_updated', { postId, living_action: updated });
      }
      res.json({ ok: true, count: count || 1 });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 9. Community Context Notes (Source Verification)
  app.post('/api/x/posts/:postId/context', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const actor = await getActorProfile(user);
      const { note_text, source_url } = req.body;
      if (!note_text?.trim()) return res.status(400).json({ error: 'Context note required' });

      const { data, error } = await supabaseAdmin
        .from('field_context_notes')
        .insert([{
          post_id: req.params.postId,
          author_id: user.id,
          author_name: actor.display_name,
          note_text: note_text.trim(),
          source_url: (source_url || '').trim(),
          helpful_count: 1
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  
  // 10. Promote / Demote Citizen to Sub-Creator (Universe Owner Only)
  app.post('/api/fields/:fieldId/members/:targetId/role', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { fieldId, targetId } = req.params;
      const nextRole = req.body.role === 'sub_creator' ? 'sub_creator' : 'citizen';

      const { data: myMem } = await supabaseAdmin
        .from('field_members')
        .select('role')
        .eq('field_id', fieldId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (myMem?.role !== 'owner') return res.status(403).json({ error: 'Only Universe Owner can assign roles' });

      await supabaseAdmin
        .from('field_members')
        .update({ role: nextRole })
        .eq('field_id', fieldId)
        .eq('user_id', targetId);

      io.emit(`universe:role:${fieldId}`, { targetId, role: nextRole });
      res.json({ ok: true, role: nextRole });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 11. Real-Time Live Stage Signaling (Start/End Stage, Raise Hand, Approve Speaker, Live Reactions)
  app.post('/api/fields/:fieldId/stage', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const actor = await getActorProfile(user);
      const { fieldId } = req.params;
      const { event, targetId, emoji } = req.body;

      io.emit(`universe:stage:${fieldId}`, {
        event, // 'start' | 'end' | 'raise_hand' | 'lower_hand' | 'promote_speaker' | 'react'
        actorId: user.id,
        actorName: actor.display_name,
        actorAvatar: actor.avatar_url,
        targetId: targetId || null,
        emoji: emoji || '🔥',
        ts: Date.now()
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Expose helper so other routes can emit notifications
  app.locals.notifyXUser = notifyUser;
};
