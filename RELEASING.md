# 发布 Mermaid Focus

## GitHub Release

1. 核对 GitHub 账号、origin、工作区和待公开的提交。同步更新 manifest.json、package.json 和 package-lock.json，在 versions.json 追加版本与最低 Obsidian 版本的映射。
2. 使用锁定依赖运行 `npm run build`，在独立测试库验证阅读视图、实时预览、缩放和禁用清理。提交并推送到 main。
3. 从项目根目录执行以下命令。提前准备英文发行说明，标签与 manifest 版本完全相同，不加 v。三个附件分别上传。

```sh
version=$(node -p "require('./manifest.json').version")
gh release create "$version" main.js manifest.json styles.css \
  --repo TYZRPVX/mermaid-focus --target "$(git rev-parse HEAD)" \
  --title "Mermaid Focus $version" --notes-file /tmp/mermaid-focus-release.md --latest
```

4. 从正式 Release 下载三个附件，逐个核对哈希。手动放入独立库的 `.obsidian/plugins/mermaid-focus/`，验证启用、打开图表、重启、设置持久化和卸载。已发布版本的修复使用新版本号。

## 社区目录

- 先核对[开发者政策](https://docs.obsidian.md/community-directory/developer-policies)中对衍生插件的要求。项目继承了 Slick Mermaid 的代码，申请前需要保留上游贡献者署名，并取得可公开验证的书面许可或满足官方规定的失联例外条件。
- 按[提交说明](https://docs.obsidian.md/Plugins/Releasing/Submit+your+plugin)，登录[社区目录](https://community.obsidian.md/)，关联 TYZRPVX，核对名称和 ID 后添加仓库。说明上游、许可链接、查看器差异和实测平台，附上对比图和 Release 链接。
- 根据审核结果处理问题。确认能在 Obsidian 内搜索并安装后，把 README 的首选安装方式改成社区市场，保留手动安装步骤。
