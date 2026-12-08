# Wander Plan · 第三新东京市

在总仓库根目录运行 `node server.js`，打开 `http://127.0.0.1:8765/tokyo3`。城市运行资源位于本目录的 `web/`。

008 supersedes the 007 quadrant layout. All four fixed recesses occupy the area-4 foreground. Roof fittings and dimensions are inferred.

# Wander Plan · 箱根 / 第三新东京市 · 主体校正007

本地白模研究，2026-12-05。当前先校正地基、方位和楼群主次；逐栋外形与密度仍在复核，未宣称1:1完成。没有推送或部署；原仓库的README、MIT及另一个agent的封面改动保留。

运行 `python serve.py`，打开 http://127.0.0.1:8780/tokyo3?scene=1 。默认从04丘之上公园方向对照沙盘。保留原有机位、光线、升降控制和H净景。按用户最新要求撤掉新增参考卡，不继续新增UI或英文/手机适配工作。

当前九个有倒角的真实升降井位于两条相交主轴，中央双塔前方保留固定方形基底。57个主区体量和固定区的L/U形、退台和长板街块是模型实现数量。米制高度是适配真实盆地的相对比例研究，非官方逐栋数据。详细来源、编号与边界见 references/地基与方位校正_004.md。

19个机位、5种光线、32秒日出展开演示、集光楼追日、焦段调整、暂停/反向/拖动升降均保留。楼体真正平移入井，屋顶完全让开后井盖闭合；道路裁切避开井口。桌面和移动端同一套几何；共享城市选择、飞行、中英切换和两首音乐。

GSI DEM10B真实高程，WGS84原点35.2665N,139.0100E，1单位=1米；18×18km地形和OSM道路/建筑平面保留。虚构城区在650米工程平台上布置；集光区有南侧整平延伸。原始DEM、OSM缓存和获取脚本保留。TV分区图、沙盘、电影画面分别记录，不混称统一精确图纸。

- `scripts/build_tokyo3.py`：可复现构建；`foundation_layout.py`：九井与方场、固定低城；`central_layout.py`：主区体量；`solar_collectors.py`：集光楼。
- `models/tokyo3_hakone_blockout.blend`：编辑源；`web/models/tokyo3.glb`：约2.5MB Draco资源。
- `archive/regions-002-approved/`：原批准白模，另开8781可看；`archive/central-003-provisional/`：弃用规则网格方案留档。
- `references/`：用户原录屏/图片、来源索引，默认不从web根发布。早先审核参考裁切图位于 `web/local-reference/`，仅用于本机对照，未上传。
- `qa/independent_layout_review_004.md`：独立还原审核；`qa/asset_qa.json`、`qa/browser_report.json`、`qa/city_gate004.log`：几何与浏览器验证。

重建和检查：

```powershell
& 'D:\Program Files\blender\blender.exe' -b --factory-startup --python-exit-code 1 -P scripts/build_tokyo3.py
& 'D:\Program Files\blender\blender.exe' -b models/tokyo3_hakone_blockout.blend --python-exit-code 1 -P scripts/qa_asset.py
python tests/test_central_layout.py
node --test tests/mechanism.test.mjs tests/dawn.test.mjs tests/optics.test.mjs
python tests/browser_check.py
python 'D:\AI\gemini\shanghai_lujiazui_3towers\.agents\skills\skyline-city-builder\scripts\verify_city_chrome.py' --slug tokyo3 --port 8780 --out qa/city_gate004 --wait-ms 7000
```

004时Blender20项资产检查通过；006另以asset_qa.json复核，无悬空、重叠闪烁、退化面等错误。保留警告：平面n-gon、独立闭合装饰在连接处重复坐标/局部隐藏背贴面、相交地理构件及非z=0的真实高程；它们不是本轮几何修正的精确贴图/拓扑优化目标。动画组的统一旋转用于朝向布局，尺度均已保持1。

004阶段浏览器覆盖桌面、手机横竖屏模拟、机位、真实升降/反向/暂停、日出端点、中英、入口按钮和参考图切换；无控制台或HTTP错误。手机是桌面Chrome模拟，未声称真机测试。仓库指定Chrome检查输出 `ERRORS: 0 []`。

已知还原待办：固定旧城仍有规则化痕迹、主楼型和隐藏背面需逐组核定、集光楼外形与动画/沙盘数量差异需单独处理。不是用增加随机栋数证明还原。

006主体变更：双塔改为画面左低右高、各自有退台肩部；右端斜顶开框楼；三角下部承托完整竖直大楼（按用户更正，非独立A形设施）；后排窄叉冠；固定低城按不同尺度街块布置L/U、长板、退台组合，固定方场三侧围合。左后集光排按沙盘可见四座，并补足前方旧城遮挡。逐栋位置与背面仍为推演，不能称全城1:1。

007追加：按用户新四框，把先前单个浅方场替换为四处固定下沉结构，实际切地、内斜坡、低位底面、围边和周边街块避让。现看 `?scene=1&preset=plan` 可直接核对四处；原控制保留。主体与来源边界见 references/主体校正_007.md。
