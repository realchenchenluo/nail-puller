(() => {
  "use strict";

  const prefix = "nail-puller:v5:";
  const tabKey = prefix + "player";
  const recentKey = prefix + "recent";
  const legacyProgress = "nail-puller-campaign";
  const legacySound = "nail-puller-sound";
  const defaultPlayer = { id: "default", name: "默认玩家" };
  const namesPrefix = prefix + "name/";
  const progressKey = (id, level) => prefix + "clear/" + JSON.stringify(id) + "/" + level;
  const soundKey = (id) => prefix + "sound/" + JSON.stringify(id);

  function read(key, fallback, session = false) {
    try {
      const storage = session ? sessionStorage : localStorage;
      return JSON.parse(storage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  function write(key, value, session = false) {
    try {
      const storage = session ? sessionStorage : localStorage;
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function playerById(id) {
    if (id === defaultPlayer.id) return defaultPlayer;
    const name = read(namesPrefix + id, null);
    return typeof name === "string" ? { id, name } : null;
  }

  function initialPlayer() {
    const id = read(tabKey, read(recentKey, defaultPlayer.id), true);
    const player = playerById(id) ?? defaultPlayer;
    write(tabKey, player.id, true);
    return player;
  }

  function list() {
    const players = [defaultPlayer];
    try {
      const ids = Object.keys(localStorage).filter((key) => key.startsWith(namesPrefix));
      const namedPlayers = ids.map((key) => playerById(key.slice(namesPrefix.length))).filter(Boolean);
      players.push(...namedPlayers.sort((first, second) => first.name.localeCompare(second.name, "zh-CN")));
    } catch {
      // The default profile can still run when browser storage is disabled.
    }
    return players;
  }

  function create(rawName) {
    const name = rawName.normalize("NFKC").trim().replace(/\s+/gu, " ");
    if (!name || name.length > 18 || /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(name)) {
      return { error: "请输入 1 到 18 个有效字符。" };
    }
    const id = "named/" + name.toLowerCase();
    if (name === defaultPlayer.name || playerById(id)) return { error: "这个昵称已存在，请直接选择或换一个昵称。" };
    if (!write(namesPrefix + id, name)) return { error: "浏览器无法保存新玩家。请检查网站存储设置。" };
    return { player: { id, name } };
  }

  function activate(id) {
    write(tabKey, id, true);
    write(recentKey, id);
  }

  function clearedLevels(id, count) {
    const legacy = id === defaultPlayer.id ? read(legacyProgress, []) : [];
    const saved = [];
    for (let index = 0; index < count; index += 1) {
      const completed = read(progressKey(id, index), false) === true;
      if (!completed && Array.isArray(legacy) && legacy.includes(index)) write(progressKey(id, index), true);
      else if (!completed) break;
      saved.push(index);
    }
    return saved;
  }

  function getSound(id) {
    return read(soundKey(id), id === defaultPlayer.id ? read(legacySound, true) : true) === true;
  }

  function affectsPlayer(key, id) {
    return key === null || key === soundKey(id) || key.startsWith(prefix + "clear/" + JSON.stringify(id) + "/") ||
      (id === defaultPlayer.id && (key === legacyProgress || key === legacySound));
  }

  function preparePreview(count) {
    const id = "preview";
    for (let level = 0; level < count; level += 1) {
      if (!write(progressKey(id, level), true)) return false;
    }
    if (!playerById(id) && !write(namesPrefix + id, "全通体验")) return false;
    activate(id);
    return initialPlayer().id === id;
  }

  window.NailSaves = {
    initialPlayer, list, create, activate, clearedLevels, getSound, affectsPlayer, preparePreview,
    markCleared: (id, level) => write(progressKey(id, level), true),
    setSound: (id, enabled) => write(soundKey(id), enabled),
  };
})();
