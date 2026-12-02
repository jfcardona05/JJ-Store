// Deploy as a versioned Apps Script web app. Only this script writes to the journal.
function doPost(e) {
  const respond = body => ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
  try {
    const properties = PropertiesService.getScriptProperties();
    const secret = properties.getProperty('SHEETS_SECRET');
    const spreadsheetId = properties.getProperty('INVENTORY_SHEET_ID');
    if (!secret || !spreadsheetId || !e.postData || e.postData.length > 40000) return respond({ error: 'invalid' });
    const request = JSON.parse(e.postData.contents);
    if (typeof request.payload !== 'string' || typeof request.signature !== 'string') return respond({ error: 'invalid' });
    const signature = Utilities.base64EncodeWebSafe(
      Utilities.computeHmacSha256Signature(request.payload, secret, Utilities.Charset.UTF_8)
    ).replace(/=+$/, '');
    let mismatch = signature.length ^ request.signature.length;
    for (let i = 0; i < signature.length; i++) mismatch |= signature.charCodeAt(i) ^ (request.signature.charCodeAt(i) || 0);
    if (mismatch) return respond({ error: 'invalid' });
    const command = JSON.parse(request.payload);
    if (!Number.isFinite(command.at) || Math.abs(Date.now() - command.at) > 90000) return respond({ error: 'invalid' });
    const append = command.kind === 'append';
    if (!append && command.kind !== 'list') return respond({ error: 'invalid' });

    const lock = LockService.getScriptLock();
    if (append && !lock.tryLock(8000)) return respond({ error: 'busy' });
    try {
      const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName('Movimientos');
      const header = ['operacion', 'producto', 'version', 'fecha', 'actor', 'accion', 'ficha_json'];
      const last = sheet.getLastRow();
      if (sheet.getRange(1, 1, 1, 7).getValues()[0].join('|') !== header.join('|')) return respond({ error: 'setup' });
      const rows = last > 1 ? sheet.getRange(2, 1, last - 1, 7).getValues() : [];
      const latest = new Map();
      for (const row of rows) latest.set(row[1], JSON.parse(row[6]));
      const items = () => ({ ok: true, items: Array.from(latest.values()) });
      if (!append) return respond(items());

      const item = command.item;
      const actor = 'email:' + command.actor;
      const existing = rows.find(row => row[0] === command.operationId);
      if (existing) {
        return respond(existing[1] === item.id && existing[4] === actor && existing[5] === command.action
          && existing[6] === JSON.stringify(item) ? items() : { error: 'conflict' });
      }
      if (item.version !== command.expected + 1 || (latest.get(item.id)?.version || 0) !== command.expected) {
        return respond({ error: 'conflict' });
      }
      const reference = item.reference.normalize('NFKC').trim().toLowerCase();
      if (Array.from(latest.values()).some(product => product.id !== item.id && product.reference.normalize('NFKC').trim().toLowerCase() === reference)) {
        return respond({ error: 'reference' });
      }
      // Only generated IDs, enumerated actions and JSON enter cells. Prefix the actor
      // to keep an unusual but valid Google email from being interpreted as a formula.
      if (last === sheet.getMaxRows()) sheet.insertRowsAfter(last, 100);
      sheet.getRange(last + 1, 1, 1, 7).setValues([[
        command.operationId, item.id, item.version, item.updatedAt, actor, command.action, JSON.stringify(item)
      ]]);
      SpreadsheetApp.flush();
      latest.set(item.id, item);
      return respond(items());
    } finally {
      if (append) lock.releaseLock();
    }
  } catch {
    return respond({ error: 'unavailable' });
  }
}
