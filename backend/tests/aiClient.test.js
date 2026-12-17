import { describe, it, expect, vi, beforeEach } from 'vitest';

const { post, config } = vi.hoisted(() => ({
  post: vi.fn(),
  config: {
    AI_MOCK: 'false',
    AI_SERVICE_URL: 'https://contoh.hf.space',
    AI_SERVICE_MODE: 'internal',
    AI_TIMEOUT_MS: 20000,
    INTERNAL_API_KEY: 'kunci-rahasia',
  },
}));

vi.mock('axios', () => ({ default: { post } }));
vi.mock('../src/config/env.js', () => ({ config, default: config }));
vi.mock('../src/services/aiMock.js', () => ({ getMockReply: vi.fn() }));

const { chat, triggerReindex } = await import('../src/services/aiClient.js');

const reply = { data: { intent: 'tanya_jam_buka', confidence: 0.97, reply: 'Buka jam 07.00.', routing: 'faq_json' } };

describe('aiClient', () => {
  beforeEach(() => {
    post.mockReset();
    config.AI_SERVICE_MODE = 'internal';
  });

  it('mode internal: kirim ke /api/v1/chat dengan kunci internal', async () => {
    post.mockResolvedValue(reply);
    const res = await chat({ session_id: 's1', message: 'jam buka?' });
    const [url, body, opts] = post.mock.calls[0];
    expect(url).toBe('https://contoh.hf.space/api/v1/chat');
    expect(body).toEqual({ session_id: 's1', message: 'jam buka?' });
    expect(opts.headers['X-Internal-Key']).toBe('kunci-rahasia');
    expect(res).toEqual({ intent: 'tanya_jam_buka', confidence: 0.97, reply: 'Buka jam 07.00.' });
  });

  it('mode simple: kirim { text } ke /chat tanpa kunci', async () => {
    config.AI_SERVICE_MODE = 'simple';
    post.mockResolvedValue(reply);
    const res = await chat({ session_id: 's1', message: 'jam buka?' });
    const [url, body, opts] = post.mock.calls[0];
    expect(url).toBe('https://contoh.hf.space/chat');
    expect(body).toEqual({ text: 'jam buka?' });
    expect(opts.headers?.['X-Internal-Key']).toBeUndefined();
    expect(res.reply).toBe('Buka jam 07.00.');
  });

  it('mode simple: pesan lebih dari 500 karakter dipotong', async () => {
    config.AI_SERVICE_MODE = 'simple';
    post.mockResolvedValue(reply);
    await chat({ session_id: 's1', message: 'a'.repeat(600) });
    expect(post.mock.calls[0][1].text).toHaveLength(500);
  });

  it('mode simple: reindex tidak memanggil apa pun', async () => {
    config.AI_SERVICE_MODE = 'simple';
    await triggerReindex();
    expect(post).not.toHaveBeenCalled();
  });

  it('mode internal: reindex tetap memanggil /api/v1/reindex', async () => {
    post.mockResolvedValue({ data: {} });
    await triggerReindex();
    expect(post.mock.calls[0][0]).toBe('https://contoh.hf.space/api/v1/reindex');
  });
});
