import {test} from "node:test"
import assert from "node:assert/strict"
import {arabic,normalizeAmount} from "./arabic.ts"
test("Arabic and Persian amount input",()=>assert.equal(normalizeAmount("١٢٣۴۵۶"),"123456"))
test("approval stage",()=>assert.equal(arabic("Manager review · Pending"),"مراجعة المدير · قيد المراجعة"))
test("leave dates",()=>assert.equal(arabic("Oct 19, 2026 · 3 days"),"١٩ أكتوبر ٢٠٢٦ · ٣ أيام"))
test("repayments",()=>assert.doesNotMatch(arabic("SAR 1,000 / month for 6 months\nNov 2026 – Apr 2027"),/[a-z]/i))
