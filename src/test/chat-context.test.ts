import { describe, expect, it } from 'vitest';
import type { UIMessage } from 'ai';
import { chatErrorMessage, selectChatContext } from '../lib/chat-context';

const msg = (id: string, role: 'user' | 'assistant', text: string): UIMessage => ({ id, role, parts: [{ type: 'text', text }] });
describe('chat context recovery', () => {
  it('keeps the latest request and complete recent turns within budget', () => {
    const messages = [msg('first', 'user', 'Create an AI'), msg('old', 'assistant', 'x'.repeat(4000)), msg('recent', 'user', 'Continue'), msg('reply', 'assistant', 'Saved'), msg('last', 'user', 'Check it')];
    const result = selectChatContext(messages, 1000);
    expect(result.shortened).toBe(true);
    expect(result.messages.map(m => m.id)).toEqual(['first', 'recent', 'reply', 'last']);
  });
  it('sends an oversized current request whole instead of blocking it', () => {
    const r = selectChatContext([msg('old', 'user', 'a'), msg('current', 'user', 'x'.repeat(2000))], 1000);
    expect(r.messages.map(m => m.id)).toEqual(['current']);
  });
  it('retains current content exactly and removes historical reasoning', () => {
    const message: UIMessage = { id: 'a', role: 'assistant', parts: [{ type: 'reasoning', text: 'x'.repeat(10000) }, { type: 'text', text: 'Saved' }] };
    const result = selectChatContext([msg('u', 'user', 'Build'), message, msg('last', 'user', 'Continue')], 1000);
    expect(result.messages[1]?.parts).toEqual([{ type: 'text', text: 'Saved' }]);
    expect(result.messages.at(-1)?.parts).toEqual([{ type: 'text', text: 'Continue' }]);
  });
  it('classifies rate and context failures separately', () => {
    expect(chatErrorMessage({ statusCode: 429 })).not.toEqual(chatErrorMessage({ statusCode: 413 }));
    expect(chatErrorMessage({ message: 'context_length_exceeded' })).toEqual(chatErrorMessage({ statusCode: 413 }));
  });
});