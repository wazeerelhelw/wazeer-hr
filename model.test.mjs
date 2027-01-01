import {test} from 'node:test'
import assert from 'node:assert/strict'
import {daysBetween, duration, repayment, attendanceClosed} from './model.ts'
test('completed attendance resets on the next calendar day',()=>{
  const shifts=[{start:+new Date(2026,11,31,9),end:+new Date(2026,11,31,17)}]
  assert.equal(attendanceClosed(shifts,new Date(2026,11,31,23,59)),true)
  assert.equal(attendanceClosed(shifts,new Date(2027,0,1,0)),false)
})
test('inclusive calendar days across a year boundary',()=>{
assert.equal(daysBetween(new Date(2026,11,31,20),new Date(2027,0,2)),3)
})
test('hours and minutes',()=>assert.equal(duration(27120000),'07:32'))
test('repayment spans next year',()=>assert.equal(repayment(6000,6,new Date(2026,9,1)),'SAR 1,000 / month for 6 months\nNov 2026 – Apr 2027'))
test('rounding remainder goes to last installment',()=>assert.match(repayment(100,3,new Date()),/Final payment SAR 33.34$/))
