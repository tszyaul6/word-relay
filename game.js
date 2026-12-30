function createGameLibrary(cards, version, random = Math.random) {
  const bytes = Math.ceil(cards.length / 8);
  const empty = () => new Uint8Array(bytes);
  const include = (bits, index) => { bits[index >> 3] |= 1 << (index % 8); };
  const has = (bits, index) => (bits[index >> 3] & (1 << (index % 8))) !== 0;
  const indices = cards.map((_, index) => index);
  const roomError = (en, zh) => Object.assign(Error(en), { zh });

  function draw(values, count) {
    const pool = [...values];
    if (pool.length < count) throw Error('The card library is too small.');
    for (let i = 0; i < count; i++) {
      const swap = i + Math.floor(random() * (pool.length - i));
      [pool[i], pool[swap]] = [pool[swap], pool[i]];
    }
    return pool.slice(0, count);
  }

  function encode(bits) {
    return btoa(String.fromCharCode(...bits)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  }

  function decode(text) {
    if (!/^[A-Za-z0-9_-]+$/.test(text)) throw roomError('This QR contains an invalid card list.', 'QR 碼中的卡片清單無效。');
    const bits = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
    if (bits.length !== bytes || encode(bits) !== text || (cards.length % 8 && bits.at(-1) >> (cards.length % 8))) {
      throw roomError('This QR contains an invalid card list.', 'QR 碼中的卡片清單無效。');
    }
    return bits;
  }

  function create(series, previous = null) {
    let used = previous ? decode(previous.used) : empty();
    let available = indices.filter(index => !has(used, index));
    const reset = available.length < 8;
    if (reset) {
      used = empty();
      previous.current.forEach(index => include(used, index));
      available = indices.filter(index => !has(used, index));
      if (available.length < 8) {
        used = empty();
        available = indices;
      }
    }
    const own = draw(available, 4);
    own.forEach(index => include(used, index));
    const round = (previous?.round ?? 0) + 1;
    const wire = ['WR1', version, series, round, encode(used), ...[...own].sort((a, b) => a - b)].join('.');
    return { role: 'host', series, round, own, used: encode(used), wire, reset };
  }

  function join(wire, previous = null) {
    if (typeof wire !== 'string' || wire.length > 400 || !wire.startsWith('WR1.')) throw roomError('Scan a Word Relay room QR.', '請掃描「密語接力」的房間 QR 碼。');
    const parts = wire.split('.');
    if (parts.length !== 9) throw roomError('This room QR is incomplete.', '這個房間 QR 碼的資料不完整。');
    const [, library, series, sequence, encoded, ...hostValues] = parts;
    if (library !== version) throw roomError('This QR uses a different card library. Open the same app version on both phones.', '這個 QR 碼使用不同的牌庫。請在兩支手機上開啟相同版本。');
    if (!/^[0-9a-f]{16}$/.test(series) || !/^[1-9][0-9]{0,8}$/.test(sequence) || hostValues.some(value => !/^(0|[1-9][0-9]{0,3})$/.test(value))) {
      throw roomError('This room QR is invalid.', '這個房間 QR 碼無效。');
    }
    const round = Number(sequence);
    if (previous?.role === 'joiner' && previous.wire === wire) return previous;
    if (previous && (previous.role !== 'host' || series !== previous.series || round !== previous.round + 1)) {
      throw roomError('Ask the other team to show the QR for the next deal.', '請對方隊伍顯示下一局的 QR 碼。');
    }
    const used = decode(encoded);
    const host = hostValues.map(Number);
    if (new Set(host).size !== 4 || host.some(index => index >= cards.length || !has(used, index))) {
      throw roomError('This QR contains an invalid deal.', 'QR 碼中的發牌資料無效。');
    }
    const available = indices.filter(index => !has(used, index));
    if (available.length < 4) throw roomError('This QR has too few cards left to join.', '這個 QR 碼的剩餘卡片不足，無法加入。');
    const own = draw(available, 4);
    own.forEach(index => include(used, index));
    return { role: 'joiner', series, round, own, current: [...host, ...own], used: encode(used), wire };
  }

  return { create, join, clue: () => draw([1, 2, 3, 4], 3) };
}
