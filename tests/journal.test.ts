import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHmac } from 'node:crypto'
import test from 'node:test'
import vm from 'node:vm'

test('el diario valida la firma, evita aplicar dos veces el mismo movimiento y detecta conflictos', () => {
  const secret = 'clave-exclusiva-para-pruebas'
  const rows: unknown[][] = [['operacion', 'producto', 'version', 'fecha', 'actor', 'accion', 'ficha_json']]
  let locked = false
  const sheet = {
    getLastRow: () => rows.length,
    getMaxRows: () => 100,
    getRange(start: number, _column: number, amount: number) {
      return {
        getValues: () => rows.slice(start - 1, start - 1 + amount),
        setValues(values: unknown[][]) {
          assert.equal(start, rows.length + 1)
          assert.equal(locked, true)
          rows.push(...values)
        },
      }
    },
  }
  const context = vm.createContext({
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (body: string) => ({ setMimeType: () => body }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (key: string) => key === 'SHEETS_SECRET' ? secret : 'test' }) },
    Utilities: {
      Charset: { UTF_8: 'utf8' }, base64EncodeWebSafe: (value: Buffer) => value.toString('base64url'),
      computeHmacSha256Signature: (value: string, key: string) => createHmac('sha256', key).update(value).digest(),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => !locked && (locked = true), releaseLock: () => { locked = false } }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }), flush: () => assert.equal(locked, true) },
  })
  vm.runInContext(readFileSync(new URL('../integrations/google/Code.gs', import.meta.url), 'utf8'), context)
  const operation = { kind: 'append', item: { id: 'product', version: 1, reference: 'Á-1' }, expected: 0, actor: '=fixture@example.com', action: 'save', operationId: 'operation-a' }
  const call = (command: unknown, signed = true, at = Date.now()) => {
    const payload = JSON.stringify({ ...(command as object), at })
    const contents = JSON.stringify({ payload, signature: signed ? createHmac('sha256', secret).update(payload).digest('base64url') : 'forged' })
    return JSON.parse(context.doPost({ postData: { contents, length: contents.length } }))
  }
  assert.equal(call(operation, false).error, 'invalid')
  assert.equal(call(operation, true, Date.now() - 120000).error, 'invalid')
  assert.equal(rows.length, 1)
  assert.equal(call(operation).ok, true)
  assert.equal(call(operation).ok, true)
  assert.equal(call({ ...operation, action: 'archive' }).error, 'conflict')
  assert.equal(rows[1][4], 'email:=fixture@example.com')
  assert.equal(rows.length, 2)
  assert.equal(call({ ...operation, operationId: 'operation-b' }).error, 'conflict')
  assert.equal(call({ ...operation, operationId: 'operation-c', item: { ...operation.item, id: 'other', reference: 'á-1' } }).error, 'reference')
  assert.equal(call({ kind: 'list' }).items.length, 1)
  assert.equal(locked, false)
})
