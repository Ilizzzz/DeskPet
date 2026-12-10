# DeskPet

DeskPet 是面向 Windows 10/11 x64 的桌面宠物应用，包含成长收藏、装扮、键鼠活动统计和
轻量生产力工具。当前版本为 `5.0.0`。

## 当前功能

- 5.0「花园与生活」：四块共享菜地、三种作物、六种鱼、材料工坊、四项每日生活委托、习惯花园与六项成长成就。
- 新增六件生活装扮、四款地毯；玩法规则与美术来源见 [5.0 设计说明](docs/design/LIFE_5.md)。

- 4.1「远行与日常」：小镇、森林、海港三张地图，十二处拜访地点，六张纪念卡和远行收藏奖励。
- 首页旅行概览、成长页居民档案、外观名称/槽位/预算筛选、工具搜索与设置操作指南。

- 星邻小镇像素社区：点击寻路、方向键/WASD 漫步、六处建筑拜访与室内对话、探索护照、每日委托和小屋主题。
- 社区目前为本地离线 NPC 世界，不含真人联机；从控制中心「社区」或首页「去小镇逛逛」进入。

- 15 个伙伴（9 个二次元动物/人物、6 位蜡笔小新主题伙伴与小白），蜡笔小新系伙伴与小白
  全部取消等级限制，开局即可选择；44 件五槽位装扮、19 款脚下地毯与透明模式。
- 每 1,500 次有效键盘输入获得 1 件公开概率装扮；掉落进度跨批次、跨日和重启保存。
- 星星币兑换、重复装扮分解、最后一件保护、心愿装扮、曾获得图鉴和历史碎片转换。
- 动感扭蛋机：100 星星币/次，按稀有度 50/30/15/5 权重抽取，重复装扮折算 5 星光碎片。
- 首页“今日运势”按日期确定性生成，跨天自动刷新，不联网也不写数据库。
- 春日部探险小游戏：派伙伴外出 5 分钟，归来获得星星币、星光碎片或 6 种专属宝藏。
- 外观页可按“伙伴 + 饰品”手动微调位置和大小，不同伙伴分别保存。
- 25% / 50% / 75% / 100% / 125% 桌宠缩放、可轻拉脱离的边缘吸附与键鼠动作反馈。
- 安装包自带安装进度动画；高 DPI 下拖动窗口尺寸稳定，不再越拖越大。
- 今日总结、番茄钟、便签、久坐提醒、待办、喝水、倒计时、纪念日、小新语录和习惯花园。

完整产品规则见 [DeskPet.md](DeskPet.md)，任务状态见 [TASKS.md](TASKS.md)，文档索引见
[docs/README.md](docs/README.md)。

## 开发环境

- Windows 10/11 x64。
- Node.js 24 LTS，最低支持 Node.js 22.13.0。
- npm 11 或兼容版本。

```powershell
npm ci
npm start
```

## 质量检查

```powershell
npm run typecheck
npm run lint
npm run format:check
npm test
npm run validate:assets
```

## 打包

```powershell
npm run package
npm run check:package
npm run make
```

产物位于 `out/`。发布前还需把 `out/DeskPet-win32-x64` 复制到项目目录外，运行
`DeskPet.exe --input-hook-smoke-test`，避免开发目录中的依赖掩盖打包缺失。

如果 Electron 下载失败，可只在当前 PowerShell 会话设置镜像后重试：

```powershell
$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'
```

## 目录

- `src/main`：窗口、托盘、系统能力和 IPC 校验。
- `src/preload`：通过 `contextBridge` 暴露最小化 API。
- `src/renderer`：桌宠和控制中心界面。
- `src/features`：成长、外观、成就和背包经济。
- `src/tools`：生产力工具。
- `src/services`：统计、设置、奖励和输入监听等共享服务。
- `src/data/catalogs`：角色、装扮、锚点、地毯、成长与经济配置。
- `public/assets`：经登记的发布资源。
- `docs`：按开发、产品、设计、发布和法律分类的文档。

渲染进程保持沙箱和上下文隔离，不启用 Node 集成。跨进程写操作均由主进程校验并写入
Electron 用户数据目录中的 SQLite 数据库。
