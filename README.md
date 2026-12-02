# 洲行接单台（《三角洲行动》派单接单一体化 · 演示 Demo）

纯前端原型，所有数据均为虚构示例，只保存在打开者自己浏览器的 localStorage（不可用时退回内存）。

当前首页为 **v3.1**：同一套页面同时适配手机和电脑（断点 768 / 1024）。手机保留底部 Tab 与左侧订单状态栏；电脑为左侧导航 + 表格/多栏布局。源码在 `src/`，运行 `python3 build.py` 会打包并更新根目录的 `index.html`。

手机或电脑打开：https://htmlpreview.github.io/?https://raw.githubusercontent.com/aka939/delta-order-demo/main/index.html

备用（需点一下 “Open the page”）：https://raw.githack.com/aka939/delta-order-demo/main/index.html

## 演示账号（密码均为 123456）
- 用户：张三 13700000001（全部认证，发单/接单都有数据）、李四 13700000002、王五 13700000003（实人逾期、未签合同、无保证金）、Mochi 13700000004、老K 13700000005
- 管理端：超级管理员 13800000001；客服·小美 13800000002；客服·阿杰 13800000003
