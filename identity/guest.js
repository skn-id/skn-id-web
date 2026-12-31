// One tab, one temporary draft. No credentials, answers or return data in the URL.
import {mountSurvey} from './Questionnaire.jsx'

export function guestFlow(showLogin) {
  const host = document.getElementById('guest')
  let pending, unmount, timer, deadline
  const limit = 30 * 60 * 1000

  function clear() {
    clearTimeout(timer)
    for (const type of ['input','keydown','pointerdown']) window.removeEventListener(type, activity, true)
    document.removeEventListener('visibilitychange', check)
    window.removeEventListener('pagehide', expire)
    pending = undefined
    unmount?.()
    unmount = undefined
    host.hidden = true
    document.getElementById('returnGuest').hidden = true
    document.getElementById('restart').hidden = true
  }
  function expire() {
    clear()
    document.getElementById('code').hidden = true
    document.getElementById('verify').reset()
    showLogin('Your unsaved answers expired. Start again to continue.')
    document.getElementById('restart').hidden = false
  }
  function check() {
    if (Date.now() >= deadline) expire()
  }
  function activity() {
    if (deadline && Date.now() >= deadline) return expire()
    deadline = Date.now() + limit
    clearTimeout(timer)
    timer = setTimeout(expire, limit)
  }
  function resume() {
    document.getElementById('login').hidden = true
    document.getElementById('restart').hidden = true
    document.getElementById('title').textContent = 'Your skin profile'
    document.getElementById('message').textContent = 'Start without an account. Leaving, refreshing or 30 minutes away can clear these answers.'
    host.hidden = false
    host.querySelector('h2')?.focus()
  }
  function start() {
    clear()
    deadline = 0
    activity()
    for (const type of ['input','keydown','pointerdown']) window.addEventListener(type, activity, true)
    document.addEventListener('visibilitychange', check)
    // A cached page must return with a way to restart, never the previous answers.
    window.addEventListener('pagehide', expire)
    resume()
    unmount = mountSurvey(null, null, {
      authenticate(draft, submit) {
        pending = {draft, submit}
        host.hidden = true
        showLogin('Save your profile, see your recommendations, and track your routine. Verify by email code in this tab to keep your answers.')
        document.getElementById('returnGuest').hidden = false
        document.getElementById('email').focus()
      },
      discard() {
        if (confirm('Discard the answers in this tab and start again?')) start()
      },
    })
  }
  document.getElementById('returnGuest').onclick = resume
  document.getElementById('restart').onclick = start
  return {start, clear, get pending() {return pending}}
}
