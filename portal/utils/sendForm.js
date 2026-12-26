/** Sends a form as its own button would. Safari before 16 has no requestSubmit(). */
export function sendForm(form) {
  if (typeof form.requestSubmit === 'function') form.requestSubmit();
  else form.querySelector('[type="submit"]')?.click();
}
