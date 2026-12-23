# userscript-hub

自用油猴脚本发布仓库，同时作为脚本的自动更新源。

## 115 多画面播放器

在 115 网盘页面上做多宫格随机播放，用于**逐条人工筛片**：喜欢的保留、不喜欢的攒起来批量移入回收站、待定的先放一边。

- **安装 / 更新地址**
  - 安装包：<https://raw.githubusercontent.com/tlzwss/Happy-Surfing/main/userscripts/115-multiview-random-v2.user.js>
  - 版本头：<https://raw.githubusercontent.com/tlzwss/Happy-Surfing/main/userscripts/115-multiview-random-v2.meta.js>
- **交流 / 反馈**：<https://github.com/tlzwss/Happy-Surfing/issues>
- **当前版本**：2.0.49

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

## LTX 破解资源库 · 一键下载（115 专用精简版）

在 [Jasna-LTX 资源库](https://ltxlib.dpdns.org/) 把 ed2k / 磁力链接一键提交到 **115 云下载**（使用当前浏览器已登录的 115 账号）。

- **安装 / 更新地址**
  - 安装包：<https://raw.githubusercontent.com/tlzwss/Happy-Surfing/main/userscripts/ltx-115.user.js>
  - 版本头：<https://raw.githubusercontent.com/tlzwss/Happy-Surfing/main/userscripts/ltx-115.meta.js>
- **当前版本**：2.5.0
- **来源**：基于官网脚本 v2.4 修改，只保留 115 云下载

### 相对原版的改动

- 移除 aria2 / qBittorrent / CloudDrive2 全部代码与网络请求（不再需要本机服务配置、密码与令牌）。
- `@connect` 从 `*`、`localhost`、`127.0.0.1` 收窄为 `115.com` 与 `clouddownload.115.com`。
- 移除 `GM_getValue` / `GM_setValue`，仅保留 `GM_xmlhttpRequest`。
- 校验收紧：链接需为 ed2k / 磁力且限制单条长度与总数；保存目录 ID 做类型与控制字符校验；事件负载限制大小并防重复 `id` 并发。
- 响应来源强制校验：缺少 `finalUrl` 或跨源重定向一律拦截；对 115 返回 `null` / 非对象做容错。
- 增加 250ms 最小提交间隔，避免连续触发 115 风控。
- 先注册事件监听再写入 `data-ltx115='4'` 标记，并补发 `ltx115:ready`，消除页面提前发事件的竞态。

### 文件布局

```
userscripts/
  ltx-115.user.js   完整脚本
  ltx-115.meta.js   仅元数据头，供 Tampermonkey 检查版本用
```

### 注意

- 页面只会通过 `ltx115:add` 提交 `{ urls, target: { type: '115', dir } }`；在站点「下载设置」里请选择 115。
- 本脚本只使用浏览器已有的 115 登录态提交任务，不读取也不保存任何账号密码或 Cookie。

## 许可

MIT
