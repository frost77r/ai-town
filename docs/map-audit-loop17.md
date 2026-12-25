# 像素场景建筑辨识 · 第 17 轮 loop

## 本轮范围

承接上一轮屋顶徽章补充，本轮继续强化默认缩放下的轮廓级辨识，不重复改建筑占地、门口、锚点或道路布局。另核对显式栅栏与路径格：当前地图没有栅栏占用路径格，既有静态绘制只画在栅栏自身地形格上。

## 调整

- 在 Canvas 建筑绘制层增加少量功能专属屋顶轮廓：咖啡馆遮阳棚条纹、图书馆小型钟楼、诊所屋顶红十字、镇政府中央屋脊与市场棚顶分段；图形严格留在建筑屋顶绘制范围，不压道路或入口。
- 保持建筑数据、地图路网、栅栏位置和服务端状态/API 不变；仅修改 `public/pixel-scene.js` 与本记录。

## 验证与边界

- `node --check public/pixel-scene.js`、`npm test`（156/156）、`git diff --check`：通过。
- 已按 `PixelMap.mapQueries.pathTilesAt()` 检查显式 `F` 栅栏格与路径逐格索引，无重叠坐标。
- 未启动常驻服务、未改 `data/`、未 push；未进行浏览器截图，因此不声称已完成真实视口视觉验收。

Co-Authored-By: Claude Code <noreply@anthropic.com>
