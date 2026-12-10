/* fluently · 云服务公共配置
   这三个值来自 WorkBuddy 云服务开通时返回的 publicConfig，
   只有它们可以出现在前端代码里；密钥、环境 ID 等留在服务端。

   重要：服务端会校验「精确的 Origin」。因此只有当页面运行在
   endpoint 对应的域名下时，云端登录与同步才会被启用；
   部署到 GitHub Pages / 本地打开时会自动进入「本地模式」，
   所有功能照常可用，记录保存在浏览器本地。
   不要把这个 endpoint 改成别的域名，也不要从 location 推导。 */
(function () {
  "use strict";

  window.FLUENT_CONFIG = {
    endpoint: "https://ielts-prep-93065.app.workbuddy.host",
    oauthRelayBaseUrl: "https://www.workbuddy.cn/v2/as/genie-baas/oauth",
    publishableKey: "wbpk_tPul7Vj9W9BrpP8ixp6Hl0_0xZRTMToD4440wLcyGyDjBvBFfNThW7e",
    sdkUrl: "https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-cloud-sdk@dev/lib/index.global.js"
  };
})();
