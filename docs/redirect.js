// Static, navigation-only link resolver for Studio and Recipes notes.
// Only the URL fragment is read; no network calls, storage, dependencies, or analytics.
(() => {
  "use strict";
  const status = document.getElementById("status");
  const detail = document.getElementById("detail");
  const action = document.getElementById("open-link");

  const fragment = window.location.hash.slice(1);
  const params = new URLSearchParams(fragment);
  const keys = [...params.keys()].sort();
  const vault = params.get("vault") || "";

  // Obsidian assigns a vault a different ID on every device, so the ID in a link
  // only matches the device it was copied from. The vault's name is the same
  // everywhere. Links keep their published ID; the bridge opens the vault by name.
  const VAULT_NAMES = new Map([
    ["8a84d1440be1405d", "Studio Vault"],
    ["5137281d3dc952ab", "Recipes"]
  ]);
  const uid = params.get("uid") || "";

  // Never accept unrecognized options: Advanced URI also supports file writes and commands.
  // Obsidian's appId is 16 hexadecimal characters. UIDs are non-sensitive opaque slugs.
  const valid =
    keys.length === 2 &&
    keys[0] === "uid" &&
    keys[1] === "vault" &&
    /^[a-f0-9]{16}$/i.test(vault) &&
    uid.length >= 8 &&
    uid.length <= 100 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(uid);

  if (!valid) {
    status.textContent = "This Studio link is incomplete or invalid.";
    detail.textContent = "A valid link needs only a vault ID and a note UID.";
    return;
  }

  // An unlisted vault ID is passed through unchanged, as before.
  const vaultTarget = VAULT_NAMES.get(vault.toLowerCase()) || vault;
  const target = "obsidian://advanced-uri?vault=" +
    encodeURIComponent(vaultTarget) + "&uid=" + encodeURIComponent(uid);
  action.href = target;
  action.hidden = false;
  status.textContent = "Opening your Studio note…";
  if (vaultTarget === "Recipes") {
    document.title = "Open recipe";
    const eyebrow = document.getElementById("eyebrow"); // absent if the browser cached an older page
    if (eyebrow) eyebrow.textContent = "RECIPES";
    status.textContent = "Opening your recipe…";
  }
  detail.textContent = "If Obsidian doesn't open automatically, use the button.";

  // The button is a fallback for browsers that block automatic app launches.
  window.location.assign(target);
})();
