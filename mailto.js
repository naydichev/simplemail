// Send mailto: link clicks to simplemail instead of the mail app; modifier-click skips it
// isTrusted: page scripts calling a.click() can't open the popup with an address they chose
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="mailto:" i]:not(svg a)');
  if (!e.isTrusted || !a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

  e.preventDefault();
  browser.runtime.sendMessage({ mailto: a.href });
}, true);
