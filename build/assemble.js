const fs = require('fs');
const read = f => fs.readFileSync(f, 'utf8');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Analysis Board — en-croissant</title>
<style>
${read('build/style.css')}
</style>
</head>
<body>
${read('build/body.html')}
<script>
${read('build/assets.js')}
${read('build/chess.js')}
${read('build/search.js')}
${read('build/app.js')}
</script>
</body>
</html>
`;
fs.writeFileSync('index.html', html);
console.log('index.html bytes:', html.length);
