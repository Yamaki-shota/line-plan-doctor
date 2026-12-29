import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

function run(...args) {
  return spawnSync(process.execPath, ["src/cli.js", ...args], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    encoding: "utf8"
  });
}

test("Markdownに判定と修正案を出し、JSONと同じ終了コードを返す", () => {
  const args = ["examples/missing-plan.md", "--min-score", "75"];
  const json = run(...args, "--json");
  const result = JSON.parse(json.stdout);
  const md = run(...args, "--markdown");

  assert.equal(md.status, 1);
  assert.equal(md.status, json.status);
  assert.equal(md.stderr, "");
  assert.match(md.stdout, /^## LINE Plan Doctor: 要修正/);
  assert.match(md.stdout, /対象: missing-plan\.md/);
  assert.ok(md.stdout.includes(`スコア: ${result.score}/100（合格ライン: 75）`));
  for (const finding of result.findings) {
    assert.ok(md.stdout.includes(`- [ ] **${finding.severity}** ${finding.category}: ${finding.title}`));
    assert.ok(md.stdout.includes(finding.recommendation));
  }
});

test("合格した資料はMarkdownでも指摘なしと表示する", () => {
  const md = run("--markdown", "examples/restaurant-plan.md");

  assert.equal(md.status, 0);
  assert.match(md.stdout, /^## LINE Plan Doctor: OK/);
  assert.match(md.stdout, /抜け漏れは見つかりませんでした。/);
  assert.doesNotMatch(md.stdout, /- \[ \]/);
});

test("MarkdownとJSONを同時に指定すると形式を選ぶように促す", () => {
  const conflict = run("examples/restaurant-plan.md", "--markdown", "--json");

  assert.equal(conflict.status, 1);
  assert.equal(conflict.stdout, "");
  assert.match(conflict.stderr, /--json と --markdown/);
});
