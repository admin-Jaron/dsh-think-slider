import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { BUNDLE, evaluateBundle, makeRequireShim } from "./helpers.mjs";

const plugin = evaluateBundle(BUNDLE, {}, makeRequireShim(createRequire(import.meta.url)("react-dom")));
const registered = new Map();
const locale = {
  register(namespace, dictionaries) {
    if (registered.has(namespace)) throw new Error("duplicate locale registration");
    registered.set(namespace, dictionaries);
    return () => registered.delete(namespace);
  },
  bind(namespace) {
    return (key) => registered.get(namespace)?.fr?.[key] ?? key;
  },
};

for (let cycle = 0; cycle < 2; cycle++) {
  const disposers = [];
  plugin.apply({
    locale,
    effect(setup) { const dispose = setup(); if (typeof dispose === "function") disposers.push(dispose); },
    slots: { inject() {} },
  });
  assert.equal(locale.bind("dsh-think-slider")("思考档位"), "Niveau de réflexion");
  for (const dispose of disposers.reverse()) dispose();
  assert.equal(registered.size, 0, "locale dictionaries must be removed on disable");
}
console.log("locale lifecycle: enable/disable/re-enable passed");
