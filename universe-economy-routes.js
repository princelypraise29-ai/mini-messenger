module.exports = function registerUniverseEconomyRoutes(app, supabaseAdmin, getAuthUser, io) {
  const GIFT_CATALOG = {
    rose: { id: 'rose', icon: '🌹', name: 'Velvet Rose', ngn: 200, usd: 1, prestige: 10 },
    flame: { id: 'flame', icon: '🔥', name: 'Phoenix Flame', ngn: 1000, usd: 3, prestige: 50 },
    lion: { id: 'lion', icon: '🦁', name: 'Golden Lion', ngn: 5000, usd: 15, prestige: 250 },
    rocket: { id: 'rocket', icon: '🚀', name: 'Supernova Jet', ngn: 15000, usd: 40, prestige: 800 },
    crown: { id: 'crown', icon: '👑', name: 'Imperial Crown', ngn: 50000, usd: 120, prestige: 3000 }
  };

  async function creditUserWallet(userId, currency, amount) {
    if (!userId || amount <= 0) return;
    const isUsd = String(currency).toUpperCase() === 'USD';
    const { data: existing } = await supabaseAdmin
      .from('universe_wallets')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (!existing) {
      await supabaseAdmin.from('universe_wallets').insert([{
        user_id: userId,
        balance_ngn: isUsd ? 0 : amount,
        balance_usd: isUsd ? amount : 0,
        total_earned_ngn: isUsd ? 0 : amount,
        total_earned_usd: isUsd ? amount : 0
      }]);
    } else {
      await supabaseAdmin.from('universe_wallets').update({
        balance_ngn: Number(existing.balance_ngn || 0) + (isUsd ? 0 : amount),
        balance_usd: Number(existing.balance_usd || 0) + (isUsd ? amount : 0),
        total_earned_ngn: Number(existing.total_earned_ngn || 0) + (isUsd ? 0 : amount),
        total_earned_usd: Number(existing.total_earned_usd || 0) + (isUsd ? amount : 0),
        updated_at: new Date().toISOString()
      }).eq('user_id', userId);
    }
  }

  // 1. Private Creator Studio & Earnings Ledger (Visible ONLY to the logged-in user)
  app.get('/api/creator-studio/me', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });

      const [walletRes, ownedFieldsRes, memCountRes] = await Promise.all([
        supabaseAdmin.from('universe_wallets').select('*').eq('user_id', user.id).maybeSingle(),
        supabaseAdmin.from('fields').select('id, name, member_count').eq('owner_id', user.id),
        supabaseAdmin.from('field_posts').select('views_count').eq('author_id', user.id)
      ]);

      const ownedFields = ownedFieldsRes.data || [];
      const fieldIds = ownedFields.map((f) => f.id);

      const { data: myTxs } = fieldIds.length
        ? await supabaseAdmin.from('universe_transactions').select('*').in('field_id', fieldIds).order('created_at', { ascending: false }).limit(50)
        : { data: [] };

      const txs = myTxs || [];
      const breakdown = { gifts_ngn: 0, vip_ngn: 0, ads_ngn: 0, gifts_usd: 0, vip_usd: 0, ads_usd: 0 };

      txs.forEach((t) => {
        const net = Number(t.founder_share || 0);
        const isUsd = t.currency === 'USD';
        if (t.tx_type === 'vip_pass') {
          if (isUsd) breakdown.vip_usd += net; else breakdown.vip_ngn += net;
        } else if (t.tx_type === 'ad_revenue') {
          if (isUsd) breakdown.ads_usd += net; else breakdown.ads_ngn += net;
        } else {
          if (isUsd) breakdown.gifts_usd += net; else breakdown.gifts_ngn += net;
        }
      });

      const totalCitizens = ownedFields.reduce((s, f) => s + Number(f.member_count || 1), 0);
      const totalViews = (memCountRes.data || []).reduce((s, p) => s + Number(p.views_count || 1), 0);

      res.json({
        wallet: walletRes.data || { balance_ngn: 0, balance_usd: 0, total_earned_ngn: 0, total_earned_usd: 0 },
        breakdown,
        recentEarnings: txs.map((t) => ({
          id: t.id,
          source: t.tx_type,
          supporter: t.payer_name,
          net_amount: t.founder_share,
          currency: t.currency,
          note: t.note,
          created_at: t.created_at
        })),
        monetizationProgress: {
          citizens: totalCitizens,
          citizensTarget: 100,
          views: totalViews,
          viewsTarget: 1000,
          adsUnlocked: totalCitizens >= 100 && totalViews >= 1000
        },
        gifts: Object.values(GIFT_CATALOG)
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  // 2. Public Top Supporters Prestige Board (Shows Gift Animals & Prestige — NEVER exposes creator cash balance)
  app.get('/api/universe-econ/:fieldId/supporters', async (req, res) => {
    try {
      const fieldId = req.params.fieldId;
      const { data: txs } = await supabaseAdmin
        .from('universe_transactions')
        .select('payer_id, payer_name, tx_type, note, created_at')
        .eq('field_id', fieldId)
        .order('created_at', { ascending: false })
        .limit(100);

      const board = new Map();
      (txs || []).forEach((t) => {
        const cur = board.get(t.payer_id) || { userId: t.payer_id, name: t.payer_name, prestige: 0, lastGift: t.note || '🌹 Velvet Rose' };
        const giftObj = Object.values(GIFT_CATALOG).find((g) => (t.note || '').includes(g.name));
        cur.prestige += giftObj ? giftObj.prestige : 25;
        if (t.note) cur.lastGift = t.note;
        board.set(t.payer_id, cur);
      });

      const rankedSupporters = Array.from(board.values())
        .sort((a, b) => b.prestige - a.prestige)
        .slice(0, 15)
        .map((s, idx) => ({
          ...s,
          rank: idx + 1,
          title: s.prestige >= 1000 ? '👑 Imperial Patron' : s.prestige >= 250 ? '🦁 Lion Supporter' : '🌹 Rising Patron'
        }));

      res.json({ supporters: rankedSupporters, catalog: Object.values(GIFT_CATALOG) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 3. Send TikTok-Style Gift or VIP Pass (85% Creator / 15% Super Messenger Platform — optional custom Governor cut)
  app.post('/api/universe-econ/:fieldId/gift', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const fieldId = req.params.fieldId;
      const { giftId, currency, customMessage } = req.body;

      const gift = GIFT_CATALOG[giftId] || GIFT_CATALOG.rose;
      const cur = String(currency || 'NGN').toUpperCase() === 'USD' ? 'USD' : 'NGN';
      const gross = cur === 'USD' ? gift.usd : gift.ngn;

      const platformShare = Number((gross * 0.15).toFixed(2));
      const creatorNet = Number((gross - platformShare).toFixed(2));

      const meta = user.user_metadata || {};
      const senderName = meta.full_name || meta.name || user.email?.split('@')[0] || 'Supporter';

      const { data: field } = await supabaseAdmin.from('fields').select('owner_id').eq('id', fieldId).single();
      if (field?.owner_id) {
        await creditUserWallet(field.owner_id, cur, creatorNet);
      }

      const giftLabel = `${gift.icon} ${gift.name}${customMessage ? ` — "${customMessage.trim()}"` : ''}`;

      const { data: txRow, error } = await supabaseAdmin
        .from('universe_transactions')
        .insert([{
          field_id: fieldId,
          payer_id: user.id,
          payer_name: senderName,
          tx_type: 'gift',
          currency: cur,
          gross_amount: gross,
          founder_share: creatorNet,
          governor_pool_share: 0,
          contributor_pool_share: 0,
          platform_share: platformShare,
          note: giftLabel
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });

      // Broadcast celebratory gift animation to everyone in the Universe (shows gift animal, NOT creator wallet)
      io.emit(`universe:gift:${fieldId}`, {
        senderName,
        giftIcon: gift.icon,
        giftName: gift.name,
        prestige: gift.prestige,
        message: customMessage || ''
      });

      res.json({ ok: true, gift, tx: txRow });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
};
