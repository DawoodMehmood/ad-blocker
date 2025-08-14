chrome.storage.local.get({ blacklist: [] }, ({ blacklist }) => {
  const hostname = window.location.hostname;
  if (blacklist.includes(hostname)) {
    // Block target="_blank" clicks
    document.addEventListener("click", e => {
      const link = e.target.closest("a[target='_blank']");
      if (link) {
        e.preventDefault();
        console.log(`Blocked opening new tab on ${hostname}`);
      }
    }, true);

    // Block window.open
    const originalOpen = window.open;
    window.open = function () {
      console.log(`Blocked window.open on ${hostname}`);
      return null;
    };
  }
});
