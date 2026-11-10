/**
 * Bộ đệm ngắn theo player: tối đa N sự kiện / TTL.
 * Khi hello: gửi lại SCENE_ENTER gần nhất (nếu còn trong TTL).
 */

export class PlayerBuffer {
  /**
   * @param {{ size: number, ttlMs: number }} opts
   */
  constructor(opts) {
    this.size = opts.size;
    this.ttlMs = opts.ttlMs;
    /** @type {Map<string, Array<object>>} */
    this._map = new Map();
  }

  /**
   * @param {string} player
   * @param {object} evt
   */
  push(player, evt) {
    this._sweep(player);
    const list = this._map.get(player) || [];
    list.push(evt);
    while (list.length > this.size) list.shift();
    this._map.set(player, list);
  }

  /**
   * @param {string} player
   * @returns {object|null}
   */
  latestSceneEnter(player) {
    this._sweep(player);
    const list = this._map.get(player) || [];
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].t === "SCENE_ENTER") return list[i];
    }
    return null;
  }

  /**
   * @param {string} player
   * @returns {object[]}
   */
  recent(player) {
    this._sweep(player);
    return [...(this._map.get(player) || [])];
  }

  _sweep(player) {
    const list = this._map.get(player);
    if (!list) return;
    const now = Date.now();
    const kept = list.filter((e) => now - (e.ts || 0) <= this.ttlMs);
    if (kept.length) this._map.set(player, kept);
    else this._map.delete(player);
  }
}
