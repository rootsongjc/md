# 微信公众号 OpenAPI 代理 Worker

公众号 OpenAPI 接口代理服务示例，将请求转发至 `https://api.weixin.qq.com`。

> 此为独立示例，不在 pnpm workspace 内。Cloudflare Pages 部署请使用下方的 Pages Function；Cloudflare Workers 部署可使用 `apps/web/worker/`。

## Cloudflare Pages 公众号图床

仓库根目录的 `functions/cgi-bin/[[path]].js` 会将公众号图床所需的三个 POST 接口转发到微信。它只支持与编辑器同源的浏览器请求，不支持作为其他网站的跨域代理。

1. 在 Cloudflare Pages 项目的构建设置中，将 **根目录**设为仓库根目录（留空），构建命令设为 `pnpm install --frozen-lockfile && pnpm web build:h5-netlify`，构建输出目录设为 `apps/web/dist`。若已在构建环境中安装依赖，可省略安装命令。
2. 将包含 `functions/` 的提交推送到 Pages 配置的生产分支，触发重新部署。Pages Git 集成会从项目根目录识别 Function，不能只上传 `dist` 静态文件。若使用 Wrangler 直接上传，在仓库根目录执行 `pnpm exec wrangler pages deploy apps/web/dist --project-name <Pages项目名>`，确保该目录下有 `functions/`。Cloudflare 控制台的静态文件直接上传不支持部署 Functions。
3. 访问站点的图床设置，选择公众号图床，代理域名填写站点源地址，例如 `https://md.jimmysong.io`（不要附带路径或尾部斜杠），填写 AppID 和新生成的 AppSecret，然后保存。
4. 部署完成后，在浏览器开发者工具的 Network 中上传图片，确认 `/cgi-bin/stable_token` 和 `/cgi-bin/media/uploadimg` 或 `/cgi-bin/material/add_material` 的 POST 不再返回 405。不要分享请求体或包含 `access_token` 的 URL。

可先用 `curl -i https://md.jimmysong.io/cgi-bin/stable_token` 检查部署：该 Function 对 GET 返回 405 和 `Allow: POST`；这只能确认路由，不代表微信认证或上传成功。上传仍失败时查看微信返回的 `errcode`：如 40164 表示出口 IP 未在公众号平台白名单中。Cloudflare 普通共享出口 IP 不保证固定，可能需要具有固定出口 IP 的代理并加入公众号 IP 白名单；请勿把整个 Cloudflare IP 段加入白名单。

AppSecret 会由浏览器通过代理发送给微信，应只在可信设备和可信站点上使用。如已泄露，请立即在微信公众平台重置，更新编辑器配置并检查账号使用情况。此 Function 不做用户身份认证；同源限制并不能阻止非浏览器客户端访问，必要时应配合 Cloudflare Access 或其他访问控制。

## 开发调试

```bash
cd docs/examples/wechat-openapi-worker
npx wrangler dev worker.js
```

## 部署

将其部署到 Cloudflare Workers 即可。
