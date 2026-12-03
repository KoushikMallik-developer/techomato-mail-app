import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { expect, it } from 'vitest'
import { makeStore } from '@/app/store'
import { MessageFrame } from './MessageFrame'

it('loads our signature logo from the current address, and leaves other links alone', () => {
  const html = '<img src="https://old.techomato.com/email/techomato-logo.png"><img src="https://old.example.com/email/techomato-logo.png">'
  render(<Provider store={makeStore()}><MessageFrame html={html} showImages /></Provider>)
  const doc = screen.getByTitle('Message body').getAttribute('srcdoc')
  expect(doc).toContain('src="https://email.techomato.com/email/techomato-logo.png"')
  expect(doc).toContain('src="https://old.example.com/email/techomato-logo.png"')
})
