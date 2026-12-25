## 第 111 轮 Three.js 居民巡航速度稳定（2026-12-25）

- 收束居民从一个地点移动到另一个地点时的速度曲线：远离目的地时直接保持 `2.6` 世界单位/秒巡航，不再经过额外加速段，避免短路线比长路线明显慢。
- 到达前仍沿用平滑缓冲区减速与最终精确落点；模型朝向继续通过最短角度差和帧率无关阻尼平滑转向，移动速度与步态强度按实际位移计算，减少滑步与到达瞬停。
- 仅修改 `public/three-scene.js` 居民视觉层与本记录，未改服务端、API、相机或环境动画；未启动常驻服务。

**验证：**`PATH=/opt/node22/bin:$PATH node --check public/app.js`、`PATH=/opt/node22/bin:$PATH node --check public/three-scene.js`、`PATH=/opt/node22/bin:$PATH npm test`（156 项通过）、`git diff --check`。未做真实浏览器/设备截图验证。
