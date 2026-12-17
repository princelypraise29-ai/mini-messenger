module.exports = function registerUniverseEconomyRoutes(app, supabaseAdmin, getAuthUser, io) {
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

  // 1. Get Universe Treasury, Pools, Bounties & Current User Wallet
  app.get('/api/universe-econ/:fieldId/treasury', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const fieldId = req.params.fieldId;

      const [txRes, bountyRes, walletRes, memRes] = await Promise.all([
        supabaseAdmin.from('universe_transactions').select('*').eq('field_id', fieldId).order('created_at', { ascending: false }).limit(50),
        supabaseAdmin.from('universe_bounties').select('*').eq('field_id', fieldId).order('created_at', { ascending: false }),
        supabaseAdmin.from('universe_wallets').select('*').eq('user_id', user.id).maybeSingle(),
        supabaseAdmin.from('field_members').select('*').eq('field_id', fieldId).eq('user_id', user.id).maybeSingle()
      ]);

      const txs = txRes.data || [];
      let totalGrossNgn = 0, founderNgn = 0, govPoolNgn = 0, contribPoolNgn = 0;
      let totalGrossUsd = 0, founderUsd = 0, govPoolUsd = 0, contribPoolUsd = 0;

      txs.forEach((t) => {
        if (t.currency === 'USD') {
          totalGrossUsd += Number(t.gross_amount || 0);
          founderUsd += Number(t.founder_share || 0);
          govPoolUsd += Number(t.governor_pool_share || 0);
          contribPoolUsd += Number(t.contributor_pool_share || 0);
        } else {
          totalGrossNgn += Number(t.gross_amount || 0);
          founderNgn += Number(t.founder_share || 0);
          govPoolNgn += Number(t.governor_pool_share || 0);
          contribPoolNgn += Number(t.contributor_pool_share || 0);
        }
      });

      res.json({
        summary: {
          ngn: { gross: totalGrossNgn, founder: founderNgn, governorPool: govPoolNgn, contributorPool: contribPoolNgn },
          usd: { gross: totalGrossUsd, founder: founderUsd, governorPool: govPoolUsd, contributorPool: contribPoolUsd }
        },
        transactions: txs,
        bounties: bountyRes.data || [],
        myWallet: walletRes.data || { balance_ngn: 0, balance_usd: 0, total_earned_ngn: 0, total_earned_usd: 0 },
        myMembership: memRes.data || null
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
  // 2. Process VIP Unlock, Drop Unlock, or Creator Tip (75% Founder / 10% Governors / 5% Top Contributors / 10% Platform)
  app.post('/api/universe-econ/:fieldId/transact', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const fieldId = req.params.fieldId;
      const { tx_type, amount, currency, note } = req.body;
      const gross = Number(amount || 0);
      if (gross <= 0) return res.status(400).json({ error: 'Valid amount required' });

      const cur = String(currency || 'NGN').toUpperCase() === 'USD' ? 'USD' : 'NGN';
      const founderShare = Number((gross * 0.75).toFixed(2));
      const governorShare = Number((gross * 0.10).toFixed(2));
      const contributorShare = Number((gross * 0.05).toFixed(2));
      const platformShare = Number((gross - founderShare - governorShare - contributorShare).toFixed(2));

      const meta = user.user_metadata || {};
      const payerName = meta.full_name || meta.name || user.email?.split('@')[0] || 'Citizen';

      // Find Founder & Governors to distribute immediate shares
      const { data: leaders } = await supabaseAdmin
        .from('field_members')
        .select('user_id, role')
        .eq('field_id', fieldId)
        .in('role', ['owner', 'sub_creator', 'governor']);

      const founder = (leaders || []).find((l) => l.role === 'owner');
      const governors = (leaders || []).filter((l) => l.role === 'sub_creator' || l.role === 'governor');

      if (founder) await creditUserWallet(founder.user_id, cur, founderShare);
      if (governors.length > 0) {
        const eachGov = Number((governorShare / governors.length).toFixed(2));
        for (const g of governors) await creditUserWallet(g.user_id, cur, eachGov);
      } else if (founder) {
        await creditUserWallet(founder.user_id, cur, governorShare);
      }

      // Grant VIP status & +40 XP if purchasing VIP Pass
      if (tx_type === 'vip_pass') {
        const nextExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        await supabaseAdmin
          .from('field_members')
          .update({ is_vip: true, vip_expires_at: nextExpiry })
          .eq('field_id', fieldId)
          .eq('user_id', user.id);
      }

      const { data: txRow, error } = await supabaseAdmin
        .from('universe_transactions')
        .insert([{
          field_id: fieldId,
          payer_id: user.id,
          payer_name: payerName,
          tx_type: tx_type || 'tip',
          currency: cur,
          gross_amount: gross,
          founder_share: founderShare,
          governor_pool_share: governorShare,
          contributor_pool_share: contributorShare,
          platform_share: platformShare,
          note: (note || '').trim()
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      io.emit(`universe:treasury:${fieldId}`, txRow);
      res.json({ ok: true, transaction: txRow });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // 3. Create & Award Community Bounties (Rewarding Top Contributors)
  app.post('/api/universe-econ/:fieldId/bounties', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const fieldId = req.params.fieldId;
      const { title, reward_amount, currency } = req.body;
      if (!title?.trim() || Number(reward_amount) <= 0) return res.status(400).json({ error: 'Bounty title and reward required' });

      const { data, error } = await supabaseAdmin
        .from('universe_bounties')
        .insert([{
          field_id: fieldId,
          creator_id: user.id,
          title: title.trim(),
          reward_amount: Number(reward_amount),
          currency: String(currency || 'NGN').toUpperCase() === 'USD' ? 'USD' : 'NGN',
          status: 'open'
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ error: error.message });
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/universe-econ/:fieldId/bounties/:bountyId/award', async (req, res) => {
    try {
      const user = await getAuthUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { fieldId, bountyId } = req.params;
      const { winnerId, winnerName } = req.body;

      const { data: bounty } = await supabaseAdmin
        .from('universe_bounties')
        .select('*')
        .eq('id', bountyId)
        .eq('field_id', fieldId)
        .single();

      if (!bounty || bounty.status === 'awarded') return res.status(400).json({ error: 'Bounty already awarded or missing' });

      await creditUserWallet(winnerId, bounty.currency, Number(bounty.reward_amount));
      await supabaseAdmin
        .from('universe_bounties')
        .update({ status: 'awarded', winner_id: winnerId, winner_name: winnerName || 'Contributor' })
        .eq('id', bountyId);

      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
};
