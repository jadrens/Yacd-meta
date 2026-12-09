> 项目关系、节点配置与当前维护流程先见 [Proxy 总入口](../../proxy/README.md)。

[中文](./README_CN.md)

> Yet Another [Clash](https://github.com/yaling888/clash) [Dashboard](https://github.com/yaling888/clash-dashboard)

## Usage

Install [twemoji](https://github.com/mozilla/twemoji-colr/releases) to display emoji better on Windows system.

The site http://yacd.metacubex.one is served with HTTP not HTTPS is because many browsers block requests to HTTP resources from a HTTPS website. If you think it's not safe, you could just download the [zip of the gh-pages](https://github.com/MetaCubeX/yacd/archive/gh-pages.zip), unzip and serve those static files with a web server(like Nginx).

**Supported URL query params**

| Param    | Description                                                                        |
| -------- | ---------------------------------------------------------------------------------- |
| hostname | Hostname of the clash backend API (usually the host part of `external-controller`) |
| port     | Port of the clash backend API (usually the port part of `external-controller`)     |
| secret   | Clash API secret (`secret` in your config.yaml)                                    |
| theme    | UI color scheme (dark, light, black, auto)                                         |
| accent   | Accent color (blue, purple, green, teal, orange, pink)                             |
| title    | Custom title for the webpage (displayed in browser tab)                            |

Relay nodes named `base{tag}` fold into `base` when it is present in the same visible list. Only a nonempty trailing `{tag}` enables folding.

## Development

```sh
# install dependencies
# you may install bun from https://bun.sh
bun install

# start the dev server
# then go to http://127.0.0.1:3000
bun start


# build optimized assets
# ready to deploy assets will be in the directory `public`
bun run build
```

## Fork 日志

- **上游仓库**：[MetaCubeX/Yacd-meta](https://github.com/MetaCubeX/Yacd-meta)（`master`）
- **分叉基线**：`853fb8e`（2026-09-29）；因本 fork 已深度定制并精简界面，与上游后续架构演进分歧较大，不再自动合并上游。

### 变更记录

- **2026-12-09**（PR #4，`6f4e102`）：优化暗色与 AMOLED 纯黑主题下页面、分组卡片与节点卡片的层级表面对比度。
- **2026-12-08 ~ 2026-12-09**（PR #3，`b3ee8ce`）：为所有策略组与节点卡片补充图标（地区国旗、配置图标 URL、协议图标、品牌/用途图标懒加载与通用兜底）。
- **2026-12-08**（PR #2，`dfe2b6e`）：新增 6 套强调色、AMOLED 纯黑主题、更多图标与 Material 动效，完善无障碍键盘导航与 reduced-motion 支持。
- **2026-12-08**（PR #1，`cb20891`）：Material 3 视觉重设计、路由按需分包、体积精简及移动端布局适配。
- **2026-11-01 ~ 2026-12-08**（`1c4205c`, `0a127dd`, `314fbda`）：支持 `base{tag}` 服务端中继节点折叠、将 `xxx[abc]` 策略组收纳为抽屉并展示分组图标。
- **2026-11-01**（`73e81b5`, `bf10246`, `e36887f`, `f68e6d9`）：侧边栏新增后端切换器且后端不可达时保持可用；配置页新增清空 DNS 缓存并在核心变更操作后刷新代理与版本。
- **2026-10-07**（`552a4ab`）：精简仪表盘（移除 Home/Rules 及非英文多语言）并重构代理列表 UI。
