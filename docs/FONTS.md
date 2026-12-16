# 离线像素字体

## 2026-10-24 字库与样张窗口

目前共11款字库，另有原来的紧凑英文3×5。右侧属性与组件精细编辑窗口均可打开「浏览字体样张…」，按中英文/英文筛选；选择只改变当前组件草稿，取消不会修改画布。

新增：PB趣味点阵、PB趣味粗体（原作BoutiqueBitmap9x9 1.93，9×9字面、11px行高）；PB方格点阵（原作Cubic 11 v1.500，11×11字面、14px行高）；Spleen5×8、Tamzen6×12、Cozette13。前三款支持中英常用文字，后三款英文优先，不能视为完整中文字体；缺字不偷偷改用另一种中文字体。

前三款为OFL1.1，转换版使用新的主名称，完整保留上游及继承的版权、M+和其他许可通知。Spleen为BSD-2-Clause，Cozette为MIT，Tamzen/Tamsyn为原作者允许使用、复制、修改及分发的宽松许可。均不是系统闭源字体，字体不统一改标为应用MIT。完整原文在`web/fonts/licenses/<id>/LICENSE.txt`，来源/原名/字形数/源文件SHA256在同目录`SOURCE.json`及`web/fonts/library-sources.json`。

官方来源：[BoutiqueBitmap9x9](https://github.com/scott0107000/BoutiqueBitmap9x9)、[Cubic11](https://github.com/ACh-K/Cubic-11)、[Spleen](https://github.com/fcambus/spleen)、[Tamzen](https://github.com/sunaku/tamzen-font)、[Cozette](https://github.com/the-moonwitch/Cozette)。Scientifica候选因继承来源仍需进一步核查，本轮不分发；Zpix未引入。

重建：在独立环境安装`fontTools==4.60.1`，下载作者源文件，按`scripts/import-font-library.py`内固定文件名准备后运行`python scripts/import-font-library.py <下载目录>`。脚本固定校验源文件/许可哈希；BDF直接读取，TTF只接受直线轮廓，按原生100字体单位一个像素在像素中心采样，不调用系统字体、不抗锯齿、不运行上游脚本。新增JSON约2.4MB，仅增加本机字库；设备每帧仍是1024字节点阵。旧fontId、已保存文字像素及校准数据保持不变。请区分字面尺寸与排版行高。

字体选择位于文字元素右侧属性栏。Fusion 12、Fusion 10 和 Ark 12 同时支持中英文；原有紧凑英文 3×5 字体仍可选择。字体以原始 BDF 点阵渲染，不依赖系统字体、Canvas 字体基线或抗锯齿阈值。只使用 1–3 倍整数放大，显示所需尺寸、裁切和缺字提示；「适应文字尺寸」不会超出屏幕边界。

Ark 缺少的字优先使用同尺寸 Fusion 12 回退；双方都缺少的字符显示占位并提示缺字。不是所有 Unicode 字符都受支持。

旧场景中已经生成的文字点阵保持原样，主动选择新字体后迁移。文字修改提交后重新生成点阵，保存到场景中；后台和网页共用这些像素，不需要后台字体加载。动态数据中文字仍需插件生成点阵。

## 来源与许可

官方版本均为 `2026.09.25`，使用简体中文 monospaced BDF；Latin 字形亦包含在同一文件内。保留完整字库，不截取常用字。

- https://github.com/TakWolf/fusion-pixel-font/releases/tag/2026.09.25
- https://github.com/TakWolf/ark-pixel-font/releases/tag/2026.09.25

字体数据适用 SIL OFL 1.1，不适用应用 MIT 许可。原始版权及依赖许可在 `web/fonts/licenses/`，随源代码与 App 一起分发。

## 重建

下载以下官方发布文件到任意文件夹，并按本地文件名命名：

| 本地文件 | 官方发布文件 | SHA-256 |
| --- | --- | --- |
| fusion12-proxy.zip | fusion-pixel-font-12px-monospaced-bdf-v2026.09.25.zip | d75f5262f108757edb0f47ee8e3d2dfdfbecfd94558faf5ffb0c06dc5866fb3b |
| fusion10-proxy.zip | fusion-pixel-font-10px-monospaced-bdf-v2026.09.25.zip | 4e0f328f55e07a971dee491cadb5472fa71587d29c33042f799fa209ebe53e2a |
| ark12-proxy.zip | ark-pixel-font-12px-monospaced-bdf-v2026.09.25.zip | 0caf9f3e14ef06aaaba10b856fc614357d857b44c6d4d210c1ff24023e4b72fa |

运行 `node scripts/import-fonts.mjs /absolute/path/to/archives`；脚本先校验 SHA-256，再转换字形及复制上游许可。缺省路径为仓库上两级的 `work/`，仅用于本地开发。输出约 5.6 MB JSON，与设备传输大小无关：设备仍只接收 1024 字节单帧点阵。

## 新增字库（2026-10-18）

Ark10使用官方2026.10.16 `ark-pixel-font-10px-monospaced-bdf-v2026.10.16.zip`，SHA256 `ddc888930f4b33ef966f23d3f834ef8488403292bd114da9c776c9a8149ab24e`，4074原生字形，缺字回退Fusion10。GNU Unifont16使用官方17.0.05 HEX，57086字形；中文16×16、英文8×16。HEX gzip SHA256 `2ae5311c8e123e9e85f5331cd012aa99757071df23243f1487fdbf8f3acd86be`，官方源包 `f287cffb26e22723aa36e6684869b0f3ff3bfb822c4b01008bd847911ec1b631`。转换脚本`import-unifont.mjs`固定两项校验；使用OFL1.1分发，原OFL/COPYING保留在`web/fonts/licenses/unifont16/`。

官方来源：https://github.com/TakWolf/ark-pixel-font/releases/tag/2026.10.16 与 https://unifoundry.com/pub/unifont/unifont-17.0.05/ 。额外JSON约5.3MB，未改动原三套字体。新版程序需全部新JSON就绪再部署，后台和浏览器共用同一字形数据。
