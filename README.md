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

基于 [MetaCubeX/Yacd-meta](https://github.com/MetaCubeX/Yacd-meta)，相比上游新增与改动内容：

- **界面精简**：移除 Home 概览页、Rules 规则页及非英文语言包，聚焦代理、连接、日志与配置页。
- **Material 3 与主题**：采用 Material 3 视觉与动效，新增 AMOLED 纯黑主题、6 套强调色（`accent` 参数）及暗色/纯黑层级表面对比度优化，路由按需分包减重。
- **代理分组与节点增强**：
  - 服务端中继节点折叠（`base{tag}` 自动折叠到 `base` 节点下）。
  - `xxx[abc]` 策略组收纳为抽屉展示。
  - 所有策略组与节点卡片自动展示图标（地区国旗、配置图标 URL、协议图标、品牌/用途图标与通用兜底）。
- **后端与配置操作**：侧边栏内置后端切换器（后端不可达时仍可操作）；配置页新增清空 DNS 缓存，核心变更操作后自动刷新代理与版本。
