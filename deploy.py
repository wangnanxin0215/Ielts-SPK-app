#!/usr/bin/env python
"""把本目录的静态站点部署到 GitHub Pages。

用法：
    GITHUB_TOKEN=<你的 token> python deploy.py
或：
    python deploy.py <你的 token>

需要 classic PAT 勾选 `repo`（或 fine-grained token 具备 Contents:write、
Pages:write）。token 只在运行时使用，不写入任何文件、不打印。

做三件事：
  1) 把全部交付文件一次性提交到 main 分支（根目录 + docs/ 双写，
     这样无论 Pages 源指向 / (root) 还是 /docs 都会生效）；
  2) 把 Pages 源统一设为 main / (root)；
  3) 轮询线上页面，确认新版已生效。
"""
import os
import sys
import json
import time
import urllib.request
import urllib.error

OWNER = "wangnanxin0215"
REPO = "Ielts-SPK-app"
BRANCH = "main"
SITE = "https://wangnanxin0215.github.io/Ielts-SPK-app/"
ROOT = os.path.dirname(os.path.abspath(__file__))
API = "https://api.github.com"

ROOT_FILES = [
    "index.html", "styles.css", "app.js", "data.js", "config.js",
    "manifest.webmanifest", "icon.svg", "sw.js", "README.md", ".nojekyll",
]
WORKFLOW = ".github/workflows/build-android.yml"


def get_token():
    t = os.environ.get("GITHUB_TOKEN") or (sys.argv[1] if len(sys.argv) > 1 else "")
    return t.strip()


def api(method, path, body=None, timeout=90):
    data = json.dumps(body, ensure_ascii=False).encode("utf-8") if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method, headers={
        "Authorization": "Bearer " + TOKEN,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "workbuddy-ielts-deploy",
        "X-GitHub-Api-Version": "2022-11-28",
    })
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, (json.loads(raw) if raw.strip() else {})
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"message": raw[:400]}
    except Exception as e:
        return -1, {"message": str(e)}


def read(rel):
    p = os.path.join(ROOT, rel.replace("/", os.sep))
    with open(p, "r", encoding="utf-8") as f:
        return f.read()


def die(label, status, payload):
    print("  !! %s -> HTTP %s: %s" % (label, status, str(payload.get("message", payload))[:300]))
    sys.exit(1)


TOKEN = get_token()
if not TOKEN:
    print("ERROR: 缺少 token。请设置 GITHUB_TOKEN 环境变量或把 token 作为第一个参数。")
    sys.exit(2)

print("== 1/4 读取 main 分支 ==")
st, ref = api("GET", "/repos/%s/%s/git/ref/heads/%s" % (OWNER, REPO, BRANCH))
if st != 200:
    die("get ref", st, ref)
base_commit = ref["object"]["sha"]
st, commit = api("GET", "/repos/%s/%s/git/commits/%s" % (OWNER, REPO, base_commit))
if st != 200:
    die("get commit", st, commit)
base_tree = commit["tree"]["sha"]
print("  base commit:", base_commit[:12], "| tree:", base_tree[:12])

print("== 2/4 构造提交（根目录 + docs/ 双写）==")
entries = []


def add(path, rel):
    content = read(rel)
    # 空文件给一个换行，避免 Git Trees API 产生空 blob 异常
    entries.append({
        "path": path,
        "mode": "100644",
        "type": "blob",
        "content": content if content else "\n",
    })


for rel in ROOT_FILES:
    add(rel, rel)
add(WORKFLOW, WORKFLOW)
for rel in ROOT_FILES:
    add("docs/" + rel, rel)

print("  待写入文件:", len(entries))
st, tree = api("POST", "/repos/%s/%s/git/trees" % (OWNER, REPO),
               {"base_tree": base_tree, "tree": entries})
if st not in (200, 201):
    die("create tree", st, tree)
new_tree = tree["sha"]

st, cm = api("POST", "/repos/%s/%s/git/commits" % (OWNER, REPO), {
    "message": "Deploy fluently: zero-build static rebuild (root + docs)",
    "tree": new_tree,
    "parents": [base_commit],
})
if st not in (200, 201):
    die("create commit", st, cm)
new_commit = cm["sha"]

st, rf = api("PATCH", "/repos/%s/%s/git/refs/heads/%s" % (OWNER, REPO, BRANCH),
             {"sha": new_commit})
if st != 200:
    die("update ref", st, rf)
print("  已提交:", new_commit[:12], "| https://github.com/%s/%s/commit/%s" % (OWNER, REPO, new_commit))

print("== 3/4 设置 Pages 源为 main / (root) ==")
st, _ = api("GET", "/repos/%s/%s/pages" % (OWNER, REPO))
method = "PUT" if st == 200 else "POST"
st2, pg = api(method, "/repos/%s/%s/pages" % (OWNER, REPO),
              {"source": {"branch": BRANCH, "path": "/"}})
if st2 in (200, 201, 204):
    print("  Pages 已设为", BRANCH, "/ (root)")
else:
    print("  ! Pages API 返回 HTTP %s（%s）——不影响文件已推送，"
          "请到 Settings -> Pages 手动选 main / (root)" % (st2, str(pg.get("message", pg))[:200]))

print("== 4/4 等待并验证线上生效 ==")
ok = False
for i in range(18):
    time.sleep(6)
    try:
        req = urllib.request.Request(SITE, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=15) as r:
            body = r.read().decode("utf-8", "replace")
        if 'id="vocabulary"' in body or "fluently" in body.lower():
            print("  线上已生效：", SITE, "| 页面字节数:", len(body))
            ok = True
            break
        print("  第 %d 次：页面已返回，但还不是新版（%d B），继续等待…" % (i + 1, len(body)))
    except Exception as e:
        print("  第 %d 次：%s" % (i + 1, str(e)[:100]))

if not ok:
    print("  超时：文件已推送，Pages 构建可能还需 1-2 分钟，请稍后刷新", SITE)
else:
    print("完成。")
