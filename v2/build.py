from pathlib import Path
src=Path(__file__).parent/'src'
css=(src/'style.css').read_text()
js=(src/'store.js').read_text()+'\n'+''.join((src/f'app{i}.js').read_text() for i in range(1,7))
html=f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="#0b0f0d">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>三角洲接单台 · 演示 v2</title>
<style>
{css}
</style>
</head>
<body>
<div id="app"></div><div id="modal"></div><div id="viewer"></div><div id="toast"></div><div id="loading"></div>
<script>
{js}
</script>
</body>
</html>
'''
out=Path(__file__).parent/'demo-v2.html'
out.write_text(html)
print('built',out,len(html))
