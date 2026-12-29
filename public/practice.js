;(() => {
  const choices = document.querySelector('#choices')
  if (choices) {
    const buttons = choices.querySelectorAll('button')
    const result = document.querySelector('#feedback')
    choices.hidden = false
    for (const button of buttons) {
      button.addEventListener('click', () => {
        for (const other of buttons) other.setAttribute('aria-pressed', String(button === other))
        const correct = button.hasAttribute('data-answer')
        result.textContent = correct
          ? 'That’s it! See the steps below.'
          : 'Try another answer or check the steps below.'
        if (correct) document.querySelector('#solution').open = true
      })
    }
  }
  const copy = document.querySelector('#copy')
  if (copy) {
    copy.hidden = false
    copy.addEventListener('click', async () => {
      const url = document.querySelector('link[rel="canonical"]').href
      const status = document.querySelector('#copied')
      try {
        await navigator.clipboard.writeText(url)
        status.textContent = 'Link copied. Only the question is shared.'
      } catch {
        status.textContent = url
      }
    })
  }
})()
