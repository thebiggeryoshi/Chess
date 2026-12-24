const fs = require('fs');
const path = require('path');
function b64(p){ return fs.readFileSync(p).toString('base64'); }
function svgUri(p){ 
  let s = fs.readFileSync(p,'utf8');
  s = s.replace(/"/g,"'").replace(/#/g,'%23').replace(/[\r\n]/g,'');
  return 'data:image/svg+xml,'+s;
}
const pieces = {};
for (const f of fs.readdirSync('assets/pieces')){
  const name = f.replace('.svg','');
  pieces[name] = svgUri(path.join('assets/pieces',f));
}
const boards = {
  gray: svgUri('assets/board-gray.svg'),
  brown: 'data:image/png;base64,'+b64('assets/board-brown.png'),
  green: 'data:image/png;base64,'+b64('assets/board-green.png'),
  blue: 'data:image/png;base64,'+b64('assets/board-blue.png'),
};
const logo = 'data:image/png;base64,'+b64('assets/logo.png');
const sounds = {
  move: 'data:audio/mpeg;base64,'+b64('/tmp/enc/sound/standard/Move.mp3'),
  capture: 'data:audio/mpeg;base64,'+b64('/tmp/enc/sound/standard/Capture.mp3'),
  check: 'data:audio/mpeg;base64,'+b64('/tmp/enc/sound/sfx/Check.mp3'),
};
let out = 'const PIECE_ASSETS=' + JSON.stringify(pieces) + ';\n';
out += 'const BOARD_ASSETS=' + JSON.stringify(boards) + ';\n';
out += 'const LOGO_URI="' + logo + '";\n';
out += 'const SOUND_ASSETS=' + JSON.stringify(sounds) + ';\n';
fs.writeFileSync('build/assets.js', out);
console.log('bytes:', out.length, 'pieces:', Object.keys(pieces).length);
