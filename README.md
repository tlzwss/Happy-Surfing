# userscript-hub

自用油猴脚本发布仓库，同时作为脚本的自动更新源。

## 115 多画面播放器

在 115 网盘页面上做多宫格随机播放，用于**逐条人工筛片**：喜欢的保留、不喜欢的攒起来批量移入回收站、待定的先放一边。

- **安装 / 更新地址**
  - 安装包：<https://raw.githubusercontent.com/tlzwss/Happy-Surfing/main/userscripts/115-multiview-random-v2.user.js>
  - 版本头：<https://raw.githubusercontent.com/tlzwss/Happy-Surfing/main/userscripts/115-multiview-random-v2.meta.js>
- **交流 / 反馈**：<https://github.com/tlzwss/Happy-Surfing/issues>
- **当前版本**：2.0.34

### 文件布局

```
userscripts/
  115-multiview-random-v2.user.js   完整脚本（hls.js 1.6.15 已内联，无第三方 CDN 依赖）
  115-multiview-random-v2.meta.js   仅元数据头，供 Tampermonkey 检查版本用
```

### 更新机制

脚本头里写了：

```
@updateURL    .../userscripts/115-multiview-random-v2.meta.js
@downloadURL  .../userscripts/115-multiview-random-v2.user.js
```

Tampermonkey 定时拉 `meta.js` 比对 `@version`，发现更高版本就提示更新；也可以手动在「已安装脚本」页点「检查更新」。
所以每次发版只需改这两个文件的 `@version` 并推送，无需重装脚本。

### 注意

- `@namespace` 固定为 `local.115.multiview.random.v2`，改名或改 namespace 会变成"新装"而不是"升级"，本地标记数据会丢。
- 脚本只在本机执行，不上传任何账号凭证；`@connect` 白名单限定在 115 相关域名与 `raw.githubusercontent.com`（仅用于版本检查）。

## 许可

MIT
