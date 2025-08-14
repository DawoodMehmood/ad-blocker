let button = document.getElementById("adBlocker");

// Load toggle state
chrome.storage.local.get("blockingEnabled", ({ blockingEnabled }) => {
  updateAdBlockerButton(blockingEnabled);
});

button.addEventListener("click", () => {
  chrome.storage.local.get("blockingEnabled", ({ blockingEnabled }) => {
    chrome.storage.local.set({ blockingEnabled: !blockingEnabled });
    updateAdBlockerButton(!blockingEnabled);
  });
});

function updateAdBlockerButton(enabled) {
  button.textContent = enabled ? "Disable Ad Blocker" : "Enable Ad Blocker";
}

// Render list from given array
function renderList(list) {
  const ul = document.getElementById("list");
  ul.innerHTML = "";
  list.forEach(domain => {
    const li = document.createElement("li");
    li.textContent = domain;

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "x";
    removeBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({ action: "removeSite", site: domain }, (response) => {
        renderList(response.blacklist);
      });
    });

    li.appendChild(removeBtn);
    ul.appendChild(li);
  });
}

// Add site to blacklist
document.getElementById("add").addEventListener("click", () => {
  const domain = document.getElementById("domain").value.trim();
  if (domain) {
    chrome.runtime.sendMessage({ action: "addSite", site: domain }, (response) => {
      renderList(response.blacklist);
      document.getElementById("domain").value = "";
    });
  }
});

// Load list when popup opens
chrome.storage.local.get({ blacklist: [] }, (data) => {
  renderList(data.blacklist);
});


let currentDomain = "";

// Get active tab domain
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const url = new URL(tabs[0].url);
  currentDomain = url.hostname;

  document.getElementById("siteInfo").innerText = `Current site: ${currentDomain}`;

  chrome.storage.local.get({ blacklist: [] }, (data) => {
    updateButton(data.blacklist.includes(currentDomain));
  });
});

function updateButton(isBlacklisted) {
  const btn = document.getElementById("toggleBlacklist");
  btn.innerText = isBlacklisted ? "Remove from Blacklist" : "Blacklist this site";
  btn.onclick = () => toggleBlacklist(isBlacklisted);
}

function toggleBlacklist(isBlacklisted) {
  chrome.storage.local.get({ blacklist: [] }, (data) => {
    let newList = data.blacklist;

    if (isBlacklisted) {
      newList = newList.filter(site => site !== currentDomain);
    } else {
      newList.push(currentDomain);
    }

    chrome.storage.local.set({ blacklist: newList }, () => {
      updateButton(!isBlacklisted);
      renderList(newList); // ✅ Refresh the list instantly
    });
  });
}

