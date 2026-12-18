import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = process.env.GITHUB_REPOSITORY ?? "Lymore01/paystack-wasm-fdw";
const [tag, version, checksum] = process.argv.slice(2);

if (!tag || !version || !checksum) {
  console.error(
    "usage: node scripts/update-release-schema.mjs <tag> <version> <sha256>",
  );
  process.exit(1);
}
if (!/^v\d+\.\d+\.\d+$/.test(tag)) {
  console.error(`invalid release tag: ${tag}`);
  process.exit(1);
}
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`invalid package version: ${version}`);
  process.exit(1);
}
if (!/^[0-9a-f]{64}$/.test(checksum)) {
  console.error(`invalid sha256 checksum: ${checksum}`);
  process.exit(1);
}

const schemaPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../sql/schema.sql",
);
const url = `https://github.com/${repo}/releases/download/${tag}/paystack_settlements_fdw.wasm`;

let schema = readFileSync(schemaPath, "utf8");
const replacements = [
  [/(fdw_package_url ')[^']*(')/, `$1${url}$2`],
  [/(fdw_package_version ')[^']*(')/, `$1${version}$2`],
  [/(fdw_package_checksum ')[^']*(')/, `$1${checksum}$2`],
];

for (const [pattern, replacement] of replacements) {
  const matches = schema.match(new RegExp(pattern.source, "g"));
  if (!matches || matches.length !== 1) {
    console.error(
      `expected exactly one match for ${pattern.source} in ${schemaPath}, found ${matches?.length ?? 0}`,
    );
    process.exit(1);
  }
  schema = schema.replace(pattern, replacement);
}

writeFileSync(schemaPath, schema);
console.log(`Updated sql/schema.sql for ${tag} (${version})`);
