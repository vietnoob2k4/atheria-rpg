/** Optional authoritative multiplayer adapter. Static hosting falls back to local play. */
export class Network {
  constructor(game, onStatus) {
    this.game = game;
    this.onStatus = onStatus;
    this.online = false;
    this.busy = false;
    this.lastTarget = null;
    this.failures = 0;
  }
  async request(path, data) {
    const response = await fetch(`/api/${path}`, {
      method: data ? 'POST' : 'GET',
      headers: data ? {
        'Content-Type': 'application/json'
      } : {},
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(4000)
    });
    if (!response.ok) throw Error(String(response.status));
    return response.json();
  }
  apply(state) {
    Object.assign(this.game.p, state.player);
    Object.assign(this.game.cool, state.cool);
    this.game.enemies = state.enemies;
    this.game.time = state.time;
    this.game.others = state.players;
    this.game.attackAnim = state.attackAnim;
    this.game.whirling = state.whirling;
    this.game.effects = state.effects;
    this.game.vfx = state.vfx || [];
    this.game.snapshotAt = performance.now();
    this.game.walking = state.walking;
    for (const e of state.events) this.game.emit(e.type, e.text);
  }
  async connect() {
    try {
      const config = await this.request('config');
      if (!config.multiplayer) return;
      this.localPlayer = {...this.game.p};
      this.apply(await this.request('join', {
        name: this.game.p.name
      }));
      this.online = true;
      this.onStatus(true);
      this.interval = setInterval(() => this.tick(), 100);
    } catch {
      this.onStatus(false);
    }
  }
  async send(action) {
    if (!this.online) return;
    try {
      await this.request('action', {
        action
      });
      this.apply(await this.request('state'));
    } catch {
      this.game.emit('toast', 'Thao tác chưa được máy chủ chấp nhận.');
    }
  }
  async tick() {
    if (this.busy || !this.online) return;
    this.busy = true;
    try {
      const target = this.game.paused ? null : this.game.target;
      const changed = JSON.stringify(target) !== JSON.stringify(this.lastTarget);
      await this.request('input', {
        keys: this.game.paused ? [] : [...this.game.keys],
        target: changed ? target : null,
        cancel: this.game.paused || !target
      });
      this.lastTarget = target ? {
        ...target
      } : null;
      this.apply(await this.request('state'));
      this.failures = 0;
    } catch {
      if (++this.failures >= 3) {
        this.online = false;
        clearInterval(this.interval);
        this.game.keys.clear();
        this.game.target = null;
        this.game.others = [];
        if (this.localPlayer) Object.assign(this.game.p, this.localPlayer);
        this.onStatus(false);
        this.game.emit('toast', 'Mất kết nối. Đã chuyển sang chơi đơn trên thiết bị.');
      }
    } finally {
      this.busy = false;
    }
  }
}
