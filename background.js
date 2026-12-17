// Ask for the API key right after install
browser.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') browser.runtime.openOptionsPage();
});

// mailto: click -> toolbar popup prefilled from the link; it composes back in the clicked tab
// The popup has no URL params, so the link waits in session storage
browser.runtime.onMessage.addListener(async ({ mailto }, sender) => {
  if (!mailto) return;
  await browser.storage.session.set({ pending: { href: mailto, tab: sender.tab.id } });

  // ponytail: separate window only if Firefox refuses openPopup
  browser.browserAction.openPopup({ windowId: sender.tab.windowId }).catch(() =>
    browser.windows.create({ type: 'popup', url: browser.runtime.getURL('popup.html'), width: 360, height: 260 }));
});
