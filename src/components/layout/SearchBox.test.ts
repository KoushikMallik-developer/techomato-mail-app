import { expect, it } from 'vitest'
import { buildQuery } from './SearchBox'

const blank = { from: '', to: '', subject: '', words: '', after: '', before: '', attachment: false, unread: false }

it('builds the API search operators from the advanced-search fields', () => {
  expect(buildQuery(blank)).toBe('')
  expect(
    buildQuery({ ...blank, from: 'ann', subject: 'q4 plan', after: '2026-01-31', attachment: true, unread: true, words: 'budget' }),
  ).toBe('from:ann subject:"q4 plan" after:2026/01/31 has:attachment is:unread budget')
  expect(buildQuery({ ...blank, to: ' Bob "B" Lee ' })).toBe('to:"Bob B Lee"')
})
