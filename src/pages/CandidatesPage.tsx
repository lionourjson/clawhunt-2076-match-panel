import { useEffect, useMemo, useState } from 'react';
import { Tag } from 'tdesign-react';
import { useParams } from 'react-router-dom';
import './candidates.css';

type Evidence = { field: string; value: string; source: string; updatedAt: string };
type Reason = { label: string; detail: string; evidence: Evidence[] };
type Candidate = { id: string; name: string; category: string; score: number; factors: { label: string; score: number }[]; penalties: string[]; reasons: Reason[] };
type MatchData = { demand: { title: string; summary: string; budget: string; location: string }; candidates: Candidate[] };

export const FALLBACK: MatchData = {
  demand: { title: '智能制造供应链协同需求', summary: '寻找具备工业数据平台与区域交付能力的解决方案伙伴', budget: '30–50 万元', location: '华东 · 苏州' },
  candidates: [
    { id: 'c-104', name: '澄海智造科技', category: '工业软件 · A档', score: 92, factors: [{ label: '能力匹配', score: 36 }, { label: '行业经验', score: 25 }, { label: '合作意愿', score: 19 }, { label: '区域适配', score: 12 }], penalties: ['规模差异 −3 分'], reasons: [
      { label: '工业数据平台经验', detail: '方案能力与需求中的设备数据接入、分析能力高度吻合。', evidence: [{ field: '解决方案标签', value: '工业数据平台；设备联网', source: '会员企业档案', updatedAt: '2026-11-28 10:30' }] },
      { label: '有制造业交付案例', detail: '近两年服务过同类制造场景。', evidence: [{ field: '行业案例', value: '离散制造数字化改造', source: '项目案例库', updatedAt: '2026-11-20 16:15' }] },
      { label: '明确表达合作意愿', detail: '近期主动更新了产业协同合作意向。', evidence: [{ field: '合作意向', value: '开放联合解决方案', source: '会员意向表', updatedAt: '2026-11-25 09:00' }] },
      { label: '交付区域相邻', detail: '服务团队覆盖目标区域。', evidence: [{ field: '服务区域', value: '苏州、无锡、上海', source: '企业服务档案', updatedAt: '2026-11-21 14:20' }] },
      { label: '超出目标企业规模', detail: '团队规模略高于优先区间。', evidence: [{ field: '团队规模', value: '120 人', source: '会员企业档案', updatedAt: '2026-11-18 11:00' }] },
    ] },
    { id: 'c-208', name: '北辰工业互联', category: '产业服务 · B档', score: 84, factors: [{ label: '能力匹配', score: 32 }, { label: '行业经验', score: 22 }, { label: '合作意愿', score: 17 }, { label: '区域适配', score: 13 }], penalties: [], reasons: [
      { label: '覆盖关键设备类型', detail: '已服务多类工业设备接入项目。', evidence: [{ field: '设备类型', value: '数控机床；注塑设备', source: '服务能力清单', updatedAt: '2026-11-23 13:40' }] },
      { label: '合作意向待确认', detail: '尚未确认本次项目排期。', evidence: [{ field: '合作状态', value: '待业务员联系', source: '商机跟进记录', updatedAt: '2026-11-27 17:00' }] },
    ] },
    { id: 'c-319', name: '青禾数科工作室', category: '数据服务 · B档', score: 76, factors: [{ label: '能力匹配', score: 30 }, { label: '行业经验', score: 18 }, { label: '合作意愿', score: 16 }, { label: '区域适配', score: 12 }], penalties: ['交付案例较少 −4 分'], reasons: [
      { label: '数据治理能力匹配', detail: '擅长数据清洗与主数据建模。', evidence: [{ field: '技术方向', value: '主数据治理；数据质量', source: '会员企业档案', updatedAt: '2026-11-22 10:05' }] },
    ] },
  ],
};

export function sortCandidates<T extends { score: number }>(items: T[]) {
  return [...items].sort((left, right) => right.score - left.score);
}

export function canSubmitRejection(reason: string, note: string) {
  return reason.trim().length > 0 && (reason !== '其他' || note.trim().length > 0);
}

export default function CandidatesPage() {
  const { id = 'SD-2048' } = useParams();
  const params = new URLSearchParams(window.location.search);
  const forcedEmpty = params.get('mock') === 'empty' || params.get('state') === 'empty';
  const initialLoading = params.get('mock') === 'slow' || params.get('state') === 'rerunning';
  const [data, setData] = useState<MatchData>(FALLBACK);
  const [loading, setLoading] = useState(initialLoading);
  const [filter, setFilter] = useState('全部分档');
  const [expanded, setExpanded] = useState<string | null>(params.get('state') === 'evidence' ? 'c-104-0' : null);
  const [rejecting, setRejecting] = useState<string | null>(params.get('state') === 'reject' ? 'c-104' : null);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState('');
  const [removed, setRemoved] = useState<string[]>([]);
  const [pendingIds, setPendingIds] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    fetch(`/api/matches/${id}/candidates?mock=${forcedEmpty ? 'empty' : 'success'}`)
      .then((r) => r.json()).then((payload: { data?: MatchData }) => { if (alive && payload.data) setData(payload.data); })
      .catch(() => undefined);
    if (initialLoading) {
      const timer = window.setTimeout(() => { if (alive) setLoading(false); }, 2400);
      return () => { alive = false; window.clearTimeout(timer); };
    }
    return () => { alive = false; };
  }, [id, forcedEmpty, initialLoading]);

  const candidates = useMemo(() => sortCandidates(data.candidates).filter((c) => !removed.includes(c.id) && (filter === '全部分档' || c.category.endsWith(filter))), [data.candidates, filter, removed]);
  const sendAction = async (candidateId: string, action: string, extra: Record<string, string> = {}) => {
    if (pendingIds.includes(candidateId)) return false;
    setPendingIds((items) => [...items, candidateId]);
    try {
      const response = await fetch(`/api/matches/${id}/actions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ candidateId, action, ...extra }) });
      if (!response.ok) throw new Error('操作暂时无法完成');
      return true;
    } finally {
      setPendingIds((items) => items.filter((item) => item !== candidateId));
    }
  };
  const accept = async (candidate: Candidate) => {
    try { if (!await sendAction(candidate.id, 'accept')) return; setRemoved((items) => [...items, candidate.id]); setNotice(`${candidate.name} 已采纳并加入待跟进`); }
    catch { setNotice('采纳失败，请稍后重试'); }
  };
  const submitRejection = async () => {
    if (!canSubmitRejection(reason, note) || !rejecting) return;
    try { if (!await sendAction(rejecting, 'reject', { reason, note })) return; setRemoved((items) => [...items, rejecting]); setRejecting(null); setNotice('已记录不合适原因'); setReason(''); setNote(''); }
    catch { setNotice('提交失败，请稍后重试'); }
  };
  const rerun = () => { setLoading(true); setNotice('匹配任务已重新启动'); window.setTimeout(() => setLoading(false), 1800); };

  return <main className="match-shell">
    <header className="topbar"><div className="brand-mark">M</div><div><strong>会员资源工作台</strong><small>供需匹配 · 资源连接</small></div><div className="top-right"><span>工作空间 / 供需匹配</span><div className="avatar">林</div></div></header>
    <div className="crumb">供需管理 <span>/</span> 需求详情 <span>/</span> 匹配推荐</div>
    <section className="demand-card"><div className="demand-main"><div className="section-kicker">需求摘要 <Tag className="ai-pill" theme="primary" variant="light" shape="round">✦ AI 建议 · 需人工确认</Tag></div><h1>{data.demand.title}</h1><p>{data.demand.summary}</p><div className="demand-meta"><span>⌖ {data.demand.location}</span><span>◷ 预算 {data.demand.budget}</span><span>▣ 需求编号 {id}</span></div></div><button className="outline-btn" onClick={rerun}>↻ 重新匹配</button></section>
    <div className="list-heading"><div><h2>推荐候选 <span className="count">{candidates.length}</span></h2><p>基于需求与会员资料生成，最终决策由业务员确认</p></div><label className="filter-label">匹配分档 <select aria-label="匹配分档" value={filter} onChange={(e) => setFilter(e.target.value)}><option>全部分档</option><option>A档</option><option>B档</option><option>C档</option></select></label></div>
    {notice && <div role="status" className="notice">✓ {notice}<button aria-label="关闭提示" onClick={() => setNotice('')}>×</button></div>}
    {loading ? <section className="empty-card" data-testid="rerun-progress"><div className="spinner"/><h3>正在重新匹配候选…</h3><p>正在分析会员能力与需求特征</p><div className="progress"><i/></div></section> : candidates.length === 0 ? <section className="empty-card" data-testid="empty-state"><div className="empty-icon">⌕</div><h3>暂时没有符合条件的候选</h3><p>调整需求条件，或重新运行匹配获取最新推荐</p><button className="primary-btn" onClick={rerun}>↻ 重新匹配</button></section> : <section className="candidate-list" data-testid="candidate-list">{candidates.map((candidate) => <article className="candidate-card" key={candidate.id}>
      <div className="candidate-head"><div className="company-avatar">{candidate.name.slice(0,1)}</div><div className="company-title"><h3>{candidate.name}<span className="verified">✓ 已认证</span></h3><span>{candidate.category.replace(/ · .*/, '')}　·　会员企业</span></div><div className="score"><strong>{candidate.score}</strong><span>匹配总分</span></div><span className={`grade ${candidate.category.includes('A档') ? 'grade-a' : 'grade-b'}`}>{candidate.category.split(' · ')[1]}</span></div>
      <div className="factor-grid">{candidate.factors.map((f) => <div className="factor" key={f.label}><div><span>{f.label}</span><b>{f.score}<small> 分</small></b></div><div className="bar"><i style={{ width: `${Math.min(100, f.score / 40 * 100)}%` }}/></div></div>)}</div>
      {candidate.penalties.length > 0 && <div className="penalty">ⓘ 惩罚扣分：{candidate.penalties.join('；')}</div>}
      <div className="reason-heading"><span>匹配理由</span><small>最多展示 4 条</small></div>
      <div className="reason-list">{candidate.reasons.slice(0, 4).map((item, index) => {
        const key = `${candidate.id}-${index}`;
        const open = expanded === key;
        return <div className={`reason-row ${open ? 'reason-open' : ''}`} key={key}>
          <button className="reason-toggle" aria-expanded={open} onClick={() => setExpanded(open ? null : key)}><span className="reason-check">✓</span><span>{item.label}</span><span className="chevron">{open ? '⌃' : '⌄'}</span></button>
          {open && <div className="evidence" data-testid="evidence-details"><p>{item.detail}</p>{item.evidence.map((ev) => <div className="evidence-grid" key={ev.field}>
            <div><small>字段名</small><b>{ev.field}</b></div><div><small>取值</small><b>{ev.value}</b></div><div><small>来源</small><b>{ev.source}</b></div><div><small>更新时间</small><b>{ev.updatedAt}</b></div>
          </div>)}</div>}
        </div>;
      })}</div>
      <footer className="card-actions"><button className="text-btn" disabled={pendingIds.includes(candidate.id)} onClick={async () => { try { if (await sendAction(candidate.id, 'later')) setNotice('已加入稍后处理'); } catch { setNotice('操作失败，请稍后重试'); } }}>稍后</button><button className="reject-btn" disabled={pendingIds.includes(candidate.id)} onClick={() => setRejecting(candidate.id)}>不合适</button><button className="primary-btn" disabled={pendingIds.includes(candidate.id)} onClick={() => accept(candidate)}>✓ 采纳并跟进</button></footer>
    </article>)}</section>}
    <div className="privacy-note">匹配建议仅供业务参考 · 所有推荐需经人工确认</div>
    {rejecting && <div className="modal-backdrop" role="presentation"><section className="reject-modal" role="dialog" aria-modal="true" aria-labelledby="reject-title"><button className="modal-close" aria-label="关闭" onClick={() => setRejecting(null)}>×</button><div className="modal-symbol">!</div><h2 id="reject-title">标记为不合适</h2><p>请选择原因，帮助完善后续推荐</p><label className="form-label">不合适原因 <span>*</span><select aria-label="不合适原因" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">请选择原因</option><option>能力不匹配</option><option>暂时无合作意愿</option><option>区域不符合</option><option>其他</option></select></label>{reason === '其他' && <label className="form-label">补充说明 <span>*</span><textarea aria-label="补充说明" value={note} onChange={(e) => setNote(e.target.value)} placeholder="请填写具体说明"/> </label>}<div className="modal-actions"><button className="outline-btn" onClick={() => setRejecting(null)}>取消</button><button className="danger-btn" disabled={!canSubmitRejection(reason, note) || pendingIds.includes(rejecting)} onClick={submitRejection}>确认不合适</button></div></section></div>}
  </main>;
}
