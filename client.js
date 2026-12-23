window.__ModuleLoader__.load({
  id: 'dsh-token-cost-badge',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'token-cost-badge';

    // DeepSeek 官方公开价，人民币 / 百万 tokens，2026-12-22 查询。
    // 来源：https://api-docs.deepseek.com/zh-cn/quick_start/pricing/
    const PRICES = {
      'deepseek-flash': {
        tier: 'flash',
        peak: { cacheRead: 0.04, cacheMiss: 2, output: 8 },
        offPeak: { cacheRead: 0.02, cacheMiss: 1, output: 4 },
      },
      'deepseek-v4-flash': {
        tier: 'flash',
        peak: { cacheRead: 0.04, cacheMiss: 2, output: 8 },
        offPeak: { cacheRead: 0.02, cacheMiss: 1, output: 4 },
      },
      'deepseek-v4-pro': {
        tier: 'pro',
        peak: { cacheRead: 0.3, cacheMiss: 9, output: 27 },
        offPeak: { cacheRead: 0.15, cacheMiss: 4.5, output: 13.5 },
      },
    };

    const ZH = {
      label: '{tokens} tokens · ≈ {cost}',
      labelNoCost: '{tokens} tokens',
      estimateNote: '本轮用量按 DeepSeek 官方公开价估算，仅供参考；实际扣费以账户账单为准。',
      modelLine: '计价模型：{model}（{period}）',
      unknown: '未知模型，未估价',
      peak: '高峰时段',
      offPeak: '空闲时段',
      inputMissLine: '输入（缓存未命中）：{tokens} tokens',
      cacheReadLine: '缓存命中输入：{tokens} tokens',
      cacheWriteLine: '缓存写入输入：{tokens} tokens',
      outputLine: '输出（含推理）：{tokens} tokens',
      reasoningLine: '其中推理：{tokens} tokens',
      noPriceNote: '该模型不在插件内置价目表中，未估算金额。',
      tipsNote: '高峰时段为北京时间工作日 9:00–12:00、14:00–18:00；未考虑法定节假日。',
    };

    const EN = {
      label: '{tokens} tokens · ≈ {cost}',
      labelNoCost: '{tokens} tokens',
      estimateNote: 'Estimated from DeepSeek public list prices. Your account invoice is authoritative.',
      modelLine: 'Priced model: {model} ({period})',
      unknown: 'unknown model, not priced',
      peak: 'peak hours',
      offPeak: 'off-peak hours',
      inputMissLine: 'Input (cache miss): {tokens} tokens',
      cacheReadLine: 'Cache-hit input: {tokens} tokens',
      cacheWriteLine: 'Cache-write input: {tokens} tokens',
      outputLine: 'Output (including reasoning): {tokens} tokens',
      reasoningLine: 'Reasoning subset: {tokens} tokens',
      noPriceNote: 'No built-in price exists for this model, so no amount was estimated.',
      tipsNote: 'Peak hours are weekdays 09:00–12:00 and 14:00–18:00 Beijing time; public holidays are not accounted for.',
    };

    const BADGE_STYLE = {
      display: 'inline-flex',
      alignItems: 'center',
      height: '22px',
      padding: '0 6px',
      border: '1px solid var(--dsw-alias-border-l1)',
      borderRadius: '999px',
      boxSizing: 'border-box',
      background: 'var(--dsw-alias-bg-layer-2)',
      color: 'var(--dsw-alias-label-secondary)',
      fontSize: '12px',
      lineHeight: '20px',
      whiteSpace: 'nowrap',
      fontVariantNumeric: 'tabular-nums',
    };

    function num(value) {
      return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
    }

    function formatCount(value) {
      return Math.round(value).toLocaleString('en-US');
    }

    function formatCost(value) {
      if (value === 0) return '¥0.00';
      if (value < 0.0001) return '<¥0.0001';
      if (value < 0.01) return '¥' + value.toFixed(4);
      if (value < 1) return '¥' + value.toFixed(3);
      return '¥' + value.toFixed(2);
    }

    // 北京时间周一至周五 9:00–12:00、14:00–18:00 为高峰；其余为空闲。
    // 这里按工作日/周末判断，法定节假日按工作日处理（估算误差见 README）。
    function isPeak(timeMs) {
      const d = new Date(timeMs + 8 * 60 * 60 * 1000);
      const day = d.getUTCDay();
      if (day === 0 || day === 6) return false;
      const minutes = d.getUTCHours() * 60 + d.getUTCMinutes();
      return (minutes >= 540 && minutes < 720) || (minutes >= 840 && minutes < 1080);
    }

    function findTurnTail(snapshot, messageId) {
      if (!snapshot || !snapshot.nodes || typeof snapshot.nodes.values !== 'function') return undefined;
      for (const node of snapshot.nodes.values()) {
        if (!node || node.kind !== 'turn-tail' || !node.data) continue;
        const closing = node.data.closing;
        if (closing && closing.finalNode && closing.finalNode.messageId === messageId) return node;
      }
      return undefined;
    }

    function pricingModel(usage) {
      const routes = Array.isArray(usage.routes) ? usage.routes : [];
      const models = [];
      for (const route of routes) {
        if (route && typeof route.model === 'string' && route.model && !models.includes(route.model)) {
          models.push(route.model);
        }
      }
      if (models.length === 0) return 'deepseek-flash';
      if (models.length === 1) return PRICES[models[0]] ? models[0] : null;
      const first = PRICES[models[0]];
      if (first && models.every(model => PRICES[model] && PRICES[model].tier === first.tier)) return models[0];
      return null;
    }

    function TokenCostBadge(props) {
      const tr = typeof props.t === 'function' ? props.t : key => key;
      const node = props.useChat(snapshot => findTurnTail(snapshot, props.messageId));
      const usage = node && node.data ? node.data.tokenUsage : undefined;
      if (!usage || typeof usage !== 'object') return null;

      const inputMiss = num(usage.uncachedInputTokens);
      const cacheRead = num(usage.cacheReadTokens);
      const cacheWrite = num(usage.cacheWriteTokens);
      const output = num(usage.outputTokens);
      const reasoning = num(usage.reasoningTokens);
      const total = num(usage.totalTokens) || (inputMiss + cacheRead + cacheWrite + output);
      if (total === 0) return null;

      const closing = node.data.closing;
      const at = closing && typeof closing.time === 'number' ? closing.time : node.data.time;
      const peak = isPeak(typeof at === 'number' ? at : Date.now());
      const model = pricingModel(usage);
      const rates = model ? PRICES[model][peak ? 'peak' : 'offPeak'] : null;
      const cost = rates === null
        ? null
        : ((inputMiss + cacheWrite) * rates.cacheMiss + cacheRead * rates.cacheRead + output * rates.output) / 1000000;

      const tokensText = formatCount(total);
      const label = cost === null
        ? tr('labelNoCost', { tokens: tokensText })
        : tr('label', { tokens: tokensText, cost: formatCost(cost) });

      const lines = [
        tr('estimateNote'),
        tr('modelLine', { model: model || tr('unknown'), period: peak ? tr('peak') : tr('offPeak') }),
        tr('inputMissLine', { tokens: formatCount(inputMiss) }),
      ];
      if (cacheRead > 0) lines.push(tr('cacheReadLine', { tokens: formatCount(cacheRead) }));
      if (cacheWrite > 0) lines.push(tr('cacheWriteLine', { tokens: formatCount(cacheWrite) }));
      lines.push(tr('outputLine', { tokens: formatCount(output) }));
      if (reasoning > 0) lines.push(tr('reasoningLine', { tokens: formatCount(reasoning) }));
      if (cost === null) lines.push(tr('noPriceNote'));
      lines.push(tr('tipsNote'));

      return h('span', {
        'data-token-cost-badge': '',
        title: lines.join('\n'),
        style: BADGE_STYLE,
      }, label);
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh: ZH, en: EN }),
          'token-cost-badge: dictionaries',
        );
        ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({
          name: 'conversation.chat.assistant-actions',
          id: 'token-cost-badge',
          order: 30,
          locale: NS,
        }, TokenCostBadge));
      },
    };
  },
});
