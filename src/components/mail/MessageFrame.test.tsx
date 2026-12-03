import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { expect, it } from 'vitest'
import { makeStore } from '@/app/store'
import { MessageFrame } from './MessageFrame'

it('loads our email images from their current address, and leaves other links alone', () => {
  const img = (url: string) => `<img src="${url}">`
  const html = ['header', 'techomato-logo', 'retired-logo'].map((f) => img(`https://old.techomato.com/email/${f}.png`)).join('') +
    img('https://old.example.com/email/header.png')
  render(<Provider store={makeStore()}><MessageFrame html={html} showImages /></Provider>)
  const doc = screen.getByTitle('Message body').getAttribute('srcdoc')
  for (const f of ['header', 'techomato-logo', 'email-logo']) expect(doc).toContain(img(`https://email.techomato.com/email/${f}.png`))
  expect(doc).toContain(img('https://old.example.com/email/header.png'))
  expect(doc).not.toContain('old.techomato.com')
})
