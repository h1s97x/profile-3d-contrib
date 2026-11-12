# 待办清单

> 记录时间：2026-11-12
> 基线：`main` @ `bc832df`（PR #9 已合入）
> 当前工作区：功能分支 `auto/gh-example-8ceb`，干净（除未跟踪的 `.codebuddy/`）

## 一、立即处理（安全）

- [ ] **确认第二枚 GitHub PAT 已撤销**（待确认，状态未知）
  - 该令牌的 scope 为 `admin:org, repo, workflow, write:packages`，且曾以明文出现在会话中；第一枚已撤销，这一枚还需确认。
  - 操作：GitHub → Settings → Developer settings → Personal access tokens → Revoke。
  - 撤销后本项目不再需要任何 GitHub 令牌；`sync-github.sh` 之后应由 CNB 流水线 Secret 提供凭据，不要写进仓库或日志。

## 二、文档与史实订正（不急，回来再做）

- [ ] `docs/roadmap/00-takeover.md` 2.5 节已过时
  - 仍写「`github-profile-3d-contrib` **未更名**」，但 GitHub 分发仓库已改名为 `h1s97x/profile-3d-contrib`（与 CNB 主仓同名），旧名返回 301；该节「若后续确需更名」的 6 步也没反映现状。
  - 建议改为：项目显示名 `Profile 3D Contrib`、主仓 `profile-3d-contrib`、GitHub 侧为兼容存量 `uses:` 的分发仓库且已改名；并补一条命名约定——跨平台项目不套单平台前缀，分类由 CNB 的 `plugins/` 分组承担。
- [ ] `sync-github.sh:10` 注释与官方行为冲突
  - 现写「旧名返回 HTTP 301，所以旧 `uses:` 坐标仍能解析」；GitHub 官方文档明确：**改名仓库的 action 调用不重定向**，旧 `uses:` 会报 `repository not found`。
  - 建议删掉「old uses coordinates still resolve」那半句，只保留「脚本显式指向当前名字」。目前所有文档已用新坐标，无实际风险。

## 三、可选清理

- [ ] `package.json` 的 `name` 仍为 `github-profile-3d-contrib`
  - `action.yml`、`README.md` 标题及 11 份文档的显示名已中性化为 `Profile 3D Contrib`。
  - `name` 与 `uses:` 坐标无关（用户执行的是构建出的镜像，不安装 npm 包）；改动需同步 `package-lock.json` 的 2 处。
- [ ] 本地工作区收尾
  - 切回 `main` 后删除已合并的 `auto/gh-example-8ceb`。
  - `.codebuddy/` 是项目数据目录，不要删除、不要提交。

## 四、发布（长期）

- [ ] `CHANGELOG.md` 的 `[Unreleased]` 已积累一批变更，`package.json` 仍是 `1.0.1`
  - 按小步发布策略逐个 patch 发版；发版时确认 `sync-github.sh` 把新 tag 推到分发仓库（脚本已用 `git describe --tags --abbrev=0` 自动推最近 tag，可用 `GITHUB_TAGS` 覆盖）。
  - 新版本发布后，同步更新 README、11 份文档、`EXAMPLES.md` 与 `examples/pipelines/github-actions.yml` 中 pin 的 `@v1.0.1`。

## 五、已确认完成（无需处理）

- [x] PR #5 / #9 已合入，`main` @ `bc832df`。
- [x] `examples/pipelines/github-actions.yml` 已补 `permissions: contents: write`，`cron` 改为每周一 18:00 UTC；与实测 workflow 的 `uses:` 坐标一致。
- [x] GitHub 分发仓库 `h1s97x/profile-3d-contrib` 有 `main` / `latest` / `v1.0.1`，container action 契约（`Dockerfile`、`entrypoint.js`、`action.yml`）完整；同步脚本已支持推 tag。
- [x] `imyaung/imyaung` 端到端验证成功（run `43143526819`）：现场构建镜像、生成 `profile-green.svg`（167 KB）、自动提交；之后只按周触发，不随 push 触发。
- [x] `LICENSE` 保留原作者 `(c) 2021 SATO, Yoshiyuki` 并追加 `(c) 2026 h1s97x`；`dist/licenses.txt` 随产物保留。
- [x] 上游来源与历史归档记录已写入 `docs/roadmap/00-takeover.md` 第零章（`v0.9.3` commit、LICENSE sha256、归档命令）。

## 六、已知但无需处理

- `examples/pipelines/github-actions.yml` 里的 `THEME` / `OUTPUT` 扁平选项未在真实 GitHub Actions 中验证；端到端运行用的是最简配置。已在 `examples/README.md` 标注。
- `.cnb.yml` / `ci.yml` 的最新一次跑批结果未在收尾时查询。
- `imyaung/imyaung` 有一个 `docs: add profile README` 初始提交，为解除「空仓库无法创建 workflow 文件」限制而建；profile 仓库保留 README 属正常。
- 根目录 README 及其 10 份翻译仍是每日触发，是面向所有用户的通用示例；每周是目标 profile 仓库的特定要求，两者不算冲突。

## 下次自动运行

- `imyaung/imyaung`：每周一 18:00 UTC（北京时间周二 02:00），下一次约 2026-11-17 02:00。
- GitHub Actions 的 `schedule` 只在默认分支生效，公共仓库高峰期可能有延迟。
