/* 喺 node 載入 src（唔開 3D、唔掂 DOM 嘅模組） */
var fs = require('fs'), vm = require('vm'), path = require('path');
var ORDER = ['p_consts', 'p_depts', 'p_open', 'p_segs', 'p_layout', 'p_menu', 'p_smart', 'p_engine', 'p_sim'];
ORDER.forEach(function (f) {
  var p = path.join(__dirname, '..', 'src', f + '.js');
  if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: p });
});
