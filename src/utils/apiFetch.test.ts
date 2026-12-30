import apiFetch from './apiFetch';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete window.fetching;
});

test('a rejected fetch releases only its own loading indicator', async () => {
  let finish!: (response: Response) => void;
  const request = vi
    .fn()
    .mockReturnValueOnce(new Promise<Response>((resolve) => (finish = resolve)))
    .mockRejectedValueOnce(new TypeError('offline'));
  vi.stubGlobal('fetch', request);
  const first = apiFetch('api/recipes/unit/');
  await expect(apiFetch('api/recipes/recipe/')).rejects.toThrow('offline');
  expect(window.fetching).toBe(1);
  finish(Response.json({ results: [] }));
  await first;
  expect(window.fetching).toBe(0);
});

test('the optional timeout also covers a stalled response body and never replays a write', async () => {
  vi.useFakeTimers();
  const request = vi.fn().mockResolvedValue({ status: 201, json: () => new Promise(() => {}) });
  vi.stubGlobal('fetch', request);
  const write = apiFetch('api/recipes/recipe/', { name: 'Toast' }, 'POST', 1000);
  const result = expect(write).rejects.toThrow(/timed out/i);
  await vi.advanceTimersByTimeAsync(1000);
  await result;
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][1].signal.aborted).toBe(true);
  expect(window.fetching).toBe(0);
});
