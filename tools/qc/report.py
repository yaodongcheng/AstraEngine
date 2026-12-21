"""Self-contained, script-free review evidence."""
from html import escape


def render(r, pictures):
    rows = r['rows']
    status = {'PASS':'通过', 'BLOCKED':'拦截', 'RUNNING':'验收中，禁止发布', 'ERROR':'异常，禁止发布'}[r['status']]
    chunks = ['''<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>Astra QC · 相机验收</title><style>
body{background:#10191d;color:#e6ebea;font:16px/1.6 system-ui;margin:3vw auto;padding:0 4vw;max-width:1190px}
small,p{color:#b3c6ca;overflow-wrap:anywhere}a{color:#ffc7ab;text-decoration:none}a:hover{text-decoration:underline}
nav{display:flex;flex-wrap:wrap;gap:6px}nav a{background:#25363c;padding:2px 8px}
article{border-top:1px solid #395158;margin:36px 0}article:target{border-top:4px solid #ffa05b}
section{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}figure{margin:0}
img{width:100%;display:block}figcaption{font-size:14px;padding:4px 0;color:#b3c6ca}
b{color:#f3c57b}h1{font-size:34px}h2{font-weight:500}.ok{color:#81dcc6}
@media(max-width:700px){section{grid-template-columns:1fr}}
</style><body id="top">''',
              f'<small>ASTRA QC　/　{r["utc"]}</small><h1>{status}　·　{len(rows)} / {r.get("total","—")} 已测</h1>',
              f'<p>候选 SHA-256　{r.get("candidate","—")}<br>规则 SHA-256　{r["contract"]}</p>']
    if 'error' in r:
        chunks.append(f'<b>中止位置 {r.get("active","—")}　{escape(r["error"])}</b>')
    if rows:
        floor = r['floor']
        chunks.append(f'''<h2>像素完全一致 {sum(x["mismatched"] == 0 for x in rows)}　
        通过近似基准 {sum(x["floorPass"] for x in rows)}　
        通过三维探测 {sum(not x["physicalFailures"] for x in rows)}</h2>
        <p>所有场景均须 RGB 逐像素一致，且三维探测通过。近似基准仅用于排查，要求 MAE ≤ {floor["mae"]}、
        灰度 SSIM ≥ {floor["ssim"]}、任一通道差值超过 50 的像素 ≤ {floor["hot"]:.1%}。
        白框标记 8 × 6 网格中平均绝对误差最大的位置。热图从黑到亮黄表示最大通道差从 0 到 255。
        缩略图仅用于定位，计算用原尺寸 {r["size"][0]} × {r["size"][1]}。{escape(r["browser"])}</p>
        <p>三维探测检查几何、换机位、转动太阳和阴影响应，不能证明城背完整或所有明暗均来自光照。报告只描述本次候选，
        无法用于授权下一次发布。</p><nav>''')
        for x in rows:
            css = '' if x['failures'] else 'ok'
            chunks.append(f'<a class="{css}" href="#s{x["id"]}">{x["id"]:03}</a>')
        chunks.append('</nav>')
    labels = ('原始 DDS', '三维相机', '逐像素误差', '几何朝向与深度', '抽测机位', '阴影开关差值 × 4')
    for x in rows:
        i, probe = x['id'], x['probe']
        px, py, w, h = x['worst']
        reason = ' · '.join(x['failures']) or '通过'
        chunks.append(f'''<article id="s{i}"><h2>{i:03}　<b>{escape(reason)}</b>　<a href="#top">↑</a></h2>
        <p>MAE {x["mae"]:.3f}　SSIM {x["ssim"]:.4f}　差值超 50 占 {x["hot"]:.2%}　不同像素 {x["mismatched"]:,}
        <br>最大误差区左上角 ({px}, {py})　{w} × {h}　局部 MAE {x["worstMAE"]:.2f}</p><section>''')
        for label, img in zip(labels, pictures[i], strict=True):
            chunks.append(f'<figure><img loading="lazy" src="data:image/webp;base64,{img}"><figcaption>{label}</figcaption></figure>')
        chunks.append(f'''</section><p>{probe["triangles"]:,.0f} 个三角形　{probe["directions"]} 个朝向区间　
        太阳方位 {x["angle"]}°　转向变化 {probe["sun"]:.2%}　阴影变化 {probe["shadow"]:.2%}　
        换机位变化 {probe["view"]:.2%}</p></article>''')
    return ''.join(chunks) + '</body></html>'
