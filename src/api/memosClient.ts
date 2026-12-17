import { requestUrl, RequestUrlResponse } from 'obsidian';
import { APIClient, ListMemosOptions, ListMemosPage, Memo } from '../types';
import { t } from '../i18n/translationManager';

export class MemosHttpError extends Error {
  constructor(readonly status: number) {
    super(`${t.t(status === 401 || status === 403 ? 'AUTH_ERROR' : 'FETCH_MEMOS_ERROR')} (HTTP ${status})`);
  }
}

// A valid token is essential. On 0.28 a bad token can still list public
// memos with HTTP 200, even when the user's private collection is nonempty.
export class MemosAPIClient implements APIClient {
  private apiPath = '/api/v1';
  private creator = '';

  constructor(private baseURL: string, private token: string) {
    this.baseURL = baseURL.trim().replace(/\/+$/, '');
  }

  private async request(path: string, method = 'GET'): Promise<RequestUrlResponse> {
    try {
      return await requestUrl({
        url: this.baseURL + this.apiPath + path,
        method,
        headers: { Authorization: `Bearer ${this.token.trim()}`, Accept: 'application/json' },
        throw: false,
      });
    } catch {
      throw new Error(t.t('NETWORK_ERROR'));
    }
  }

  private readJson(response: RequestUrlResponse): unknown {
    if (response.status !== 200) throw new MemosHttpError(response.status);
    try {
      return response.json as unknown;
    } catch {
      throw new Error(t.t('INVALID_RESPONSE'));
    }
  }

  private async authenticate(): Promise<void> {
    let response = await this.request('/auth/me');
    if (response.status === 410 || response.status === 404) {
      this.apiPath = '/api';
      response = await this.request('/auth/me');
      if (response.status === 404) {
        // Earlier v1 servers used a session or auth status endpoint.
        this.apiPath = '/api/v1';
        response = await this.request('/auth/sessions/current');
        if (response.status === 404) response = await this.request('/auth/status', 'POST');
      }
    }
    // A bad authentication request cannot be fixed by retrying the list filter.
    if (response.status === 400) throw new Error(t.t('AUTH_ERROR'));
    const data = this.readJson(response) as { user?: { name?: unknown }, name?: unknown } | null;
    const name = data?.user?.name ?? data?.name;
    if (typeof name !== 'string' || !/^users\/[^/\s]+$/.test(name)) {
      throw new Error(t.t('AUTH_ERROR'));
    }
    this.creator = name;
  }

  async listMemos(opts: ListMemosOptions = {}): Promise<ListMemosPage> {
    if (!this.creator) await this.authenticate();
    const params = new URLSearchParams();
    params.set('pageSize', String(opts.pageSize ?? 100));
    if (opts.pageToken) params.set('pageToken', opts.pageToken);
    if (opts.filter) params.set('filter', opts.filter);

    const data = this.readJson(await this.request(`/memos?${params.toString()}`)) as
      { memos?: Memo[], nextPageToken?: string } | null;
    if (!Array.isArray(data?.memos) ||
        (data.nextPageToken !== undefined && typeof data.nextPageToken !== 'string')) {
      throw new Error(t.t('INVALID_RESPONSE'));
    }
    // Recent APIs may also list other people's visible memos and replies.
    const memos = data.memos.filter(memo => {
      if (!memo || typeof memo !== 'object' ||
          (memo.creator !== undefined && typeof memo.creator !== 'string') ||
          (memo.parent != null && typeof memo.parent !== 'string')) {
        throw new Error(t.t('INVALID_RESPONSE'));
      }
      return !memo.parent && (!memo.creator || memo.creator === this.creator);
    });
    return { memos, nextPageToken: data.nextPageToken ?? '' };
  }
}
