import {test} from 'node:test'
import assert from 'node:assert/strict'
import {translate} from '../web/locale.mjs'
test('language choice maintains stable amounts and name in primary paths',()=>{
 assert.equal(translate('Sponsor Kiko’s care','ms'),'Taja penjagaan Kiko')
 assert.equal(translate('Simulate RM20.00 gift','ms'),'Simulasi sumbangan RM20.00')
 assert.equal(translate('4 open nights','ms'),'4 malam belum ditaja')
 assert.equal(translate('Sponsor a night','en'),'Sponsor a night')
 assert.equal(translate('Kiko','ms'),'Kiko')
 assert.equal(translate('  Gift  ','ms'),'  Sumbangan  ')
 assert.equal(translate('Monthly care & public ledger','ms'),'Penjagaan bulanan & rekod awam')
})
