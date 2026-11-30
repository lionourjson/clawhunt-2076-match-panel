import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';

describe('App 路由', () => {
  it('打开匹配候选页面并展示需求摘要', async () => {
    window.history.replaceState({}, '', '/match/sd/SD-2048/candidates');
    render(<App />);
    expect(await screen.findByText('智能制造供应链协同需求')).toBeInTheDocument();
    expect(document.querySelector('.ai-pill')?.textContent).toContain('AI 建议 · 需人工确认');
  });
});
