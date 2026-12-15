/** Minimal Chrome DevTools Protocol client surface for headless browser smoke probes. */
export interface CdpSession {
  send: (
    method: string,
    params?: Record<string, unknown>,
  ) => Promise<Record<string, unknown>>;
  waitForLoad: (timeoutMs: number) => Promise<void>;
  consoleErrors: string[];
  pageErrors: string[];
  failedResponses: Array<{ url: string; status: number }>;
  close: () => void;
}

function connectWebSocket(wsUrl: string, timeoutMs: number): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const timer = setTimeout(
      () => reject(new Error('CDP WebSocket connect timeout')),
      timeoutMs,
    );

    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve(ws);
    });
    ws.addEventListener('error', (ev) => {
      clearTimeout(timer);
      reject(new Error(`CDP WebSocket error: ${String(ev)}`));
    });
  });
}

function extractConsoleErrorText(params: Record<string, unknown>): string {
  const args = Array.isArray(params.args) ? params.args : [];
  const text = args
    .map((a) => {
      const obj = a as { value?: unknown; description?: string };
      return obj.value !== undefined ? String(obj.value) : (obj.description ?? '');
    })
    .filter(Boolean)
    .join(' ');
  return text || 'console.error';
}

export async function createCdpSession(
  wsUrl: string,
  timeoutMs: number,
): Promise<CdpSession> {
  const ws = await connectWebSocket(wsUrl, timeoutMs);
  const pending = new Map<
    number,
    { resolve: (val: Record<string, unknown>) => void; reject: (err: Error) => void }
  >();
  let nextId = 1;

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedResponses: Array<{ url: string; status: number }> = [];
  let loadResolve: (() => void) | undefined;
  const loadPromise = new Promise<void>((resolve) => {
    loadResolve = resolve;
  });

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(String(event.data)) as {
      id?: number;
      method?: string;
      params?: Record<string, unknown>;
      result?: Record<string, unknown>;
      error?: { message?: string };
    };
    if (typeof msg.id === 'number') {
      const waiter = pending.get(msg.id);
      if (!waiter) return;
      pending.delete(msg.id);
      if (msg.error) waiter.reject(new Error(msg.error.message ?? 'CDP command failed'));
      else waiter.resolve(msg.result ?? {});
      return;
    }

    if (msg.method === 'Page.loadEventFired') {
      loadResolve?.();
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
      consoleErrors.push(extractConsoleErrorText(msg.params));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const details = (msg.params?.exceptionDetails ?? {}) as {
        text?: string;
        exception?: { description?: string };
      };
      pageErrors.push(details.exception?.description ?? details.text ?? 'Uncaught exception');
    } else if (msg.method === 'Network.responseReceived') {
      const response = (msg.params?.response ?? {}) as { url?: string; status?: number };
      if ((response.status ?? 0) >= 400) {
        failedResponses.push({ url: response.url ?? '', status: response.status ?? 0 });
      }
    }
  });

  const send = (method: string, params: Record<string, unknown> = {}) =>
    new Promise<Record<string, unknown>>((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP timeout waiting for ${method}`));
      }, timeoutMs);

      pending.set(id, {
        resolve: (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });

  async function waitForLoad(waitMs: number): Promise<void> {
    let loadTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        loadPromise,
        new Promise<void>((_, reject) => {
          loadTimer = setTimeout(
            () => reject(new Error(`Navigation timeout after ${waitMs}ms`)),
            waitMs,
          );
        }),
      ]);
    } finally {
      if (loadTimer) clearTimeout(loadTimer);
    }
  }

  return {
    send,
    waitForLoad,
    consoleErrors,
    pageErrors,
    failedResponses,
    close: () => ws.close(),
  };
}
