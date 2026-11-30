import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import App from '../App';
import { server } from '../setupTests';
import { canSubmitRejection, sortCandidates } from './CandidatesPage';

afterEach(() => { cleanup(); window.history.replaceState({}, '', '/match/sd/SD-2048/candidates'); });
function renderMatch(state = '') {
  window.history.replaceState({}, '', `/match/sd/SD-2048/candidates${state ? `?state=${state}` : ''}`);
  return render(<App />);
}

describe('匹配推荐面板', () => {
  it('显示按分数降序候选、因子和惩罚说明，理由不超过四条', async () => {
    renderMatch();
    await screen.findByText('澄海智造科技');
    expect(screen.getByText('92')).toBeInTheDocument();
    expect(document.querySelector('.penalty')?.textContent).toContain('规模差异 −3 分');
    expect(screen.getAllByRole('button', { name: /工业数据平台经验|有制造业交付案例|明确表达合作意愿|交付区域相邻/ })).toHaveLength(4);
    expect(screen.getByText('北辰工业互联')).toBeInTheDocument();
    expect(canSubmitRejection('', '')).toBe(false);
    expect(sortCandidates([{ id: 'low', score: 42 }, { id: 'high', score: 91 }]).map((item) => item.id)).toEqual(['high', 'low']);
  });

  it('未选不合适原因时禁用提交，选择原因后才可提交', async () => {
    renderMatch('reject');
    const submit = screen.getByRole('button', { name: '确认不合适' });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText('不合适原因'), { target: { value: '能力不匹配' } });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await screen.findByRole('status')).textContent).toContain('已记录不合适原因');
  });

  it('其他原因必须填写说明', async () => {
    renderMatch('reject');
    fireEvent.change(screen.getByLabelText('不合适原因'), { target: { value: '其他' } });
    expect(screen.getByRole('button', { name: '确认不合适' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('补充说明'), { target: { value: '当前排期无法配合' } });
    expect(screen.getByRole('button', { name: '确认不合适' })).toBeEnabled();
  });

  it('采纳请求期间禁用重复操作，成功后候选从待复核列表移除', async () => {
    let actionCalls = 0;
    server.use(http.post('*/api/matches/:id/actions', async () => {
      actionCalls += 1;
      await delay(80);
      return HttpResponse.json({ code: 0, data: { accepted: true } });
    }));
    renderMatch();
    await screen.findByText('澄海智造科技');
    const accept = screen.getAllByRole('button', { name: '✓ 采纳并跟进' })[0];
    fireEvent.click(accept);
    expect(accept).toBeDisabled();
    fireEvent.click(accept);
    await waitFor(() => expect(screen.queryByText('澄海智造科技')).not.toBeInTheDocument());
    expect(actionCalls).toBe(1);
    expect(screen.getByText('北辰工业互联')).toBeInTheDocument();
  });

  it('按分档筛选候选', async () => {
    renderMatch();
    await screen.findByText('北辰工业互联');
    fireEvent.change(screen.getByLabelText('匹配分档'), { target: { value: 'A档' } });
    expect(screen.getByText('澄海智造科技')).toBeInTheDocument();
    expect(screen.queryByText('北辰工业互联')).not.toBeInTheDocument();
  });

  it('展开理由时展示完整证据字段', async () => {
    renderMatch();
    await screen.findByText('澄海智造科技');
    fireEvent.click(screen.getByRole('button', { name: /工业数据平台经验/ }));
    expect(screen.getByText('解决方案标签')).toBeInTheDocument();
    expect(screen.getByText('工业数据平台；设备联网')).toBeInTheDocument();
    expect(screen.getByText('会员企业档案')).toBeInTheDocument();
    expect(screen.getByText('2026-11-28 10:30')).toBeInTheDocument();
  });

  it('空态可重新匹配，重跑时展示进度', async () => {
    renderMatch('empty');
    await screen.findByTestId('empty-state');
    fireEvent.click(screen.getAllByRole('button', { name: /重新匹配/ })[1]);
    expect(screen.getByTestId('rerun-progress')).toBeInTheDocument();
  });

  it('稍后操作通过 mock 接口确认', async () => {
    renderMatch();
    await screen.findByText('澄海智造科技');
    fireEvent.click(screen.getAllByRole('button', { name: '稍后' })[0]);
    expect((await screen.findByRole('status')).textContent).toContain('已加入稍后处理');
  });
});
