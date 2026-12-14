# 发布 Mermaid Focus

## 首次发布

从插件项目根目录执行。先核对 GitHub 账号、远端和要公开的提交。若 GitHub CLI 认证失效，先运行 `gh auth login`。构建环境需要按 README 准备依赖。首次发布也可以直接使用已经验证过的本地构建产物。

```sh
git status --short
git remote -v
git log -1 --stat
gh auth status
git push -u origin main
gh release create 1.0.0 main.js manifest.json styles.css \
  --repo TYZRPVX/mermaid-focus --target "$(git rev-parse HEAD)" \
  --title "Mermaid Focus 1.0.0" \
  --notes "Read Mermaid diagrams in a floating viewer with cursor-centered zoom, panning, and native toolbar integration."
```

也可以通过 [GitHub Releases](https://github.com/TYZRPVX/mermaid-focus/releases/new) 创建正式版本。标签与 manifest 版本完全相同，不加 v。单独上传三个文件，不能只传 zip。

## 试用与社区审核

1. 在空白测试库中使用 BRAT 添加 `TYZRPVX/mermaid-focus`，从已发布的版本验证安装。用 README 里的图表检查阅读模式和 Live Preview。
2. 阅读 [Obsidian 开发者政策](https://docs.obsidian.md/Developer+policies) 和 [提交说明](https://github.com/obsidianmd/obsidian-releases#submit-your-plugin-or-theme)。确认社区列表没有同名或同 ID 的插件。
3. Fork [obsidian-releases](https://github.com/obsidianmd/obsidian-releases)，在新分支的 community-plugins.json 数组末尾追加下方对象。只修改该文件，在前一个对象后补逗号。
4. 发起 PR，选择 Community Plugin 模板，按实际情况完成清单。建议标题为 `Add plugin: Mermaid Focus`。说明上游来源、差异和已测试平台。公开发布不等于社区审核通过。

```json
{
  "id": "mermaid-focus",
  "name": "Mermaid Focus",
  "author": "Rex",
  "description": "Read Mermaid diagrams in a floating viewer with pan, zoom, and theme-aware colors.",
  "repo": "TYZRPVX/mermaid-focus"
}
```

可粘贴到 PR 描述中，保留官方模板要求的其他内容。

> Mermaid Focus is an independent MIT-licensed derivative of [Slick Mermaid](https://github.com/pasevin/obsidian-slick-mermaid) 0.1.9. It adds a floating reader with cursor-centered zoom, fit and original-scale shortcuts, and position preservation on resize. The viewer button shares the native Live Preview toolbar, and users can hide inline zoom controls. Upstream attribution and license notices are retained. Tested in Live Preview and Reading view on macOS with Obsidian 1.15.1.

## 之后升级

同步更新 manifest.json、package.json 和 package-lock.json 的项目版本，并在 versions.json 追加版本与最低 Obsidian 版本的映射。运行 `npm run build`，在测试库验证后提交并推送。用新版本号重复创建 Release，更新说明和三个附件。社区收录后，常规版本更新无需重复提交收录申请。
