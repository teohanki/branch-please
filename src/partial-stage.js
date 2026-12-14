/*
 * partial-stage.js — изолированный модуль для урока `git add -p`.
 * Без зависимостей. CommonJS (module.exports) + браузерный глобал PartialStage
 * через обычный тег script (без require).
 *
 * Модель:
 *   splitCandidateLines(indexed, working) -> массив кандидатов
 *     { line (1-based), original, replacement, token }
 *     только для строк, которые реально отличаются; число строк должно совпадать.
 *   stageCandidateLines(indexed, working, tokens) -> новая строка индекса,
 *     где заменены ТОЛЬКО выбранные строки; working не изменяется.
 *
 * Терминаторы строк (LF, CRLF, одиночный CR) и отсутствие финального newline
 * сохраняются побайтово: строки хранятся вместе со своими окончаниями.
 *
 * Токен самодостаточен: кодирует индекс строки, исходное и новое значение.
 * При применении токен сверяется с ОБОИМИ текущими снимками — устаревший,
 * чужой или подменённый токен отклоняется.
 *
 * Коды ошибок (err.code): TYPE, LENGTH, TOKEN, RANGE, DUPLICATE, STALE.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module && typeof module.exports === 'object') {
    module.exports = api;
  } else {
    root.PartialStage = api;
  }
})(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var TOKEN_PREFIX = 'ps1:';

  function fail(code, message) {
    var err = new Error(message);
    err.code = code;
    throw err;
  }

  function assertString(value, name) {
    if (typeof value !== 'string') fail('TYPE', name + ' must be a string');
  }

  // Разбиение на строки ВМЕСТЕ с терминаторами; финальная строка без
  // newline сохраняется как есть. Пустая строка -> [].
  function splitKeepEnds(text) {
    var lines = [];
    var start = 0;
    var i = 0;
    while (i < text.length) {
      var ch = text.charAt(i);
      if (ch === '\n' || ch === '\r') {
        var end = i + 1;
        if (ch === '\r' && text.charAt(i + 1) === '\n') end = i + 2;
        lines.push(text.slice(start, end));
        start = end;
        i = end;
      } else {
        i += 1;
      }
    }
    if (start < text.length) lines.push(text.slice(start));
    return lines;
  }

  function lineArrays(indexed, working) {
    assertString(indexed, 'indexed');
    assertString(working, 'working');
    var a = splitKeepEnds(indexed);
    var b = splitKeepEnds(working);
    if (a.length !== b.length) {
      fail('LENGTH', 'line count changed: indexed=' + a.length + ', working=' + b.length);
    }
    return [a, b];
  }

  function makeToken(i, original, replacement) {
    return TOKEN_PREFIX + encodeURIComponent(JSON.stringify([i, original, replacement]));
  }

  function parseToken(token, lineCount) {
    if (typeof token !== 'string' || token.slice(0, TOKEN_PREFIX.length) !== TOKEN_PREFIX) {
      fail('TOKEN', 'malformed token');
    }
    var payload;
    try {
      payload = JSON.parse(decodeURIComponent(token.slice(TOKEN_PREFIX.length)));
    } catch (e) {
      fail('TOKEN', 'malformed token payload');
    }
    if (!Array.isArray(payload) || payload.length !== 3 ||
        typeof payload[0] !== 'number' || !Number.isInteger(payload[0]) ||
        typeof payload[1] !== 'string' || typeof payload[2] !== 'string') {
      fail('TOKEN', 'malformed token structure');
    }
    var i = payload[0];
    if (i < 0 || i >= lineCount) fail('RANGE', 'line index out of range: ' + i);
    if (payload[1] === payload[2]) fail('TOKEN', 'token does not describe a change');
    return { index: i, original: payload[1], replacement: payload[2] };
  }

  function splitCandidateLines(indexed, working) {
    var pair = lineArrays(indexed, working);
    var a = pair[0];
    var b = pair[1];
    var candidates = [];
    for (var i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        candidates.push({
          line: i + 1,
          original: a[i],
          replacement: b[i],
          token: makeToken(i, a[i], b[i])
        });
      }
    }
    return candidates;
  }

  function stageCandidateLines(indexed, working, tokens) {
    var pair = lineArrays(indexed, working);
    var a = pair[0].slice();
    var b = pair[1];
    if (!Array.isArray(tokens)) fail('TYPE', 'tokens must be an array');

    // Фаза 1: разбор и проверка дубликатов (до каких-либо изменений).
    var seen = Object.create(null);
    var parsed = [];
    for (var k = 0; k < tokens.length; k++) {
      var t = parseToken(tokens[k], a.length);
      var key = String(t.index);
      if (seen[key]) fail('DUPLICATE', 'duplicate line selection: ' + (t.index + 1));
      seen[key] = true;
      parsed.push(t);
    }

    // Фаза 2: сверка с ОБОИМИ актуальными снимками (защита от устаревания/подмены).
    for (var j = 0; j < parsed.length; j++) {
      var p = parsed[j];
      if (a[p.index] !== p.original || b[p.index] !== p.replacement) {
        fail('STALE', 'stale or foreign token at line ' + (p.index + 1));
      }
    }

    // Фаза 3: применение только выбранных строк.
    for (var m = 0; m < parsed.length; m++) {
      a[parsed[m].index] = parsed[m].replacement;
    }
    return a.join('');
  }

  return {
    splitCandidateLines: splitCandidateLines,
    stageCandidateLines: stageCandidateLines
  };
});