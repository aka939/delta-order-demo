# 三角洲行动 · 派单接单一体化平台（演示 Demo）

纯前端演示原型，所有数据均为虚构示例，只保存在打开者自己浏览器的 localStorage（不可用时退回内存）。

| 版本 | 文件 | 手机打开（推荐） |
|---|---|---|
| v2（当前） | `index.html` | https://htmlpreview.github.io/?https://raw.githubusercontent.com/aka939/delta-order-demo/main/index.html |
| v1（旧版） | `v1/index.html` | https://htmlpreview.github.io/?https://raw.githubusercontent.com/aka939/delta-order-demo/main/v1/index.html |

## v2 演示账号（密码均为 123456，登录页可一键登录）
- 管理端：超级管理员 13800000001；客服 13800000002 / 13800000003（权限受限）
- 打手：13900000001 ~ 13900000008（…06 待审核，…07 已封禁）
- 老板：13700000001 ~ 13700000005

## 源码
`v2/src/` 为拆分源码（style.css、store.js 数据层/API、app1~6.js 界面与交互），`v2/build.py` 打包成单文件 `index.html`。
