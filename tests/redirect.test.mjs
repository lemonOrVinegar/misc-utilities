import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../docs/redirect.js", import.meta.url), "utf8");
const vault = "ef6ca3e3b524d22f";
const uid = "sample-lighthouse-lilac-river-1234567890ab";

function visit(hash) {
  const nodes = Object.fromEntries(["status", "detail", "open-link", "eyebrow"].map(id => [id, {
    textContent: "", hidden: true, href: ""
  }]));
  const opened = [];
  runInNewContext(source, {
    URLSearchParams,
    document: { getElementById: id => nodes[id] },
    window: { location: { hash, assign: value => opened.push(value) } }
  });
  return { nodes, opened };
}

test("opens exactly the targeted vault ID and opaque note UID", () => {
  const result = visit(`#vault=${vault}&uid=${uid}`);
  const expected = `obsidian://advanced-uri?vault=${vault}&uid=${uid}`;
  assert.deepEqual(result.opened, [expected]);
  assert.equal(result.nodes["open-link"].href, expected);
  assert.equal(result.nodes["open-link"].hidden, false);
});

test("opens the Studio vault by name when a link carries its published ID", () => {
  for (const id of ["8a84d1440be1405d", "8A84D1440BE1405D"]) {
    const result = visit(`#vault=${id}&uid=${uid}`);
    const expected = `obsidian://advanced-uri?vault=Studio%20Vault&uid=${uid}`;
    assert.deepEqual(result.opened, [expected]);
    assert.equal(result.nodes["open-link"].href, expected);
  }
});

test("opens the Recipes vault by name when a link carries its published ID", () => {
  for (const id of ["5137281d3dc952ab", "5137281D3DC952AB"]) {
    const result = visit(`#vault=${id}&uid=${uid}`);
    const expected = `obsidian://advanced-uri?vault=Recipes&uid=${uid}`;
    assert.deepEqual(result.opened, [expected]);
    assert.equal(result.nodes["open-link"].href, expected);
    assert.equal(result.nodes.eyebrow.textContent, "RECIPES");
  }
});

test("leaves the page's Studio wording alone for a Studio link", () => {
  const result = visit(`#vault=8a84d1440be1405d&uid=${uid}`);
  assert.equal(result.nodes.eyebrow.textContent, "");
  assert.equal(result.nodes.status.textContent, "Opening your Studio note…");
});

for (const [label, hash] of [
  ["missing vault", `#uid=${uid}`],
  ["named vault", `#vault=studio&uid=${uid}`],
  ["vault name in the link", `#vault=Studio%20Vault&uid=${uid}`],
  ["Recipes vault name in the link", `#vault=Recipes&uid=${uid}`],
  ["duplicate UID", `#vault=${vault}&uid=${uid}&uid=other-id`],
  ["extra command", `#vault=${vault}&uid=${uid}&commandid=workspace%3Aclose`],
  ["extra write option", `#vault=${vault}&uid=${uid}&data=test`],
  ["encoded ampersand in UID", `#vault=${vault}&uid=test%26commandid%3Dclose`],
  ["path-like UID", `#vault=${vault}&uid=private%2Ffolder%2Fnote`],
  ["empty fragment", ""]
]) {
  test(`rejects ${label}`, () => {
    const result = visit(hash);
    assert.deepEqual(result.opened, []);
    assert.equal(result.nodes["open-link"].hidden, true);
  });
}
