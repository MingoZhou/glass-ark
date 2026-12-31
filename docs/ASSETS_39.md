# 3.9 林下寻迹 · PC 资源

## 考察员

`src3/art/Ranger39.blend` 是 Blender 4.3 的分件骨架工程。头部由截面插值、眼窝、眉弓、鼻翼和口唇局部形变构成。低马尾、鬓发和翻领沿曲线铺设。面部颜色随头部 UV 运动，眼睑和口型尚未独立绑定。场景内从近处观察时，注意侧面发际线与领口。

公开版没有面部位图。游戏在本地通过 `src3/field-palette.js` 的矢量路径、渐变和确定性雀斑生成颜色图。Blender 中可以查看头部几何和 UV，眉眼唇色需进入游戏查看。重建时在项目根目录执行以下命令。

```sh
blender -b -t 3 --python-exit-code 1 -P src3/art/ranger39.py
python src3/build.py
python src3/test_build.py
```

首次重建前请备份手动编辑过的角色工程。网页运行时无需 Blender。着装采用亚麻织物颜色和程序纤维，背包及肩带使用皮革颜色、粗糙度和法线。皮肤高光独立于织物。

## Poly Haven

本轮从 Poly Haven 素材 API 取得 1K JPG，核对源文件 MD5，转成 512 像素 WebP。素材按 [CC0](https://polyhaven.com/license) 提供。Diffuse 使用 sRGB，其他通道按线性数据采样。网页内嵌本地资源，游玩无需联网。旧材质见 [3.8 来源](ASSETS_38.md)。

| 资源 | 作者与分工 | 用途 |
| --- | --- | --- |
| [Rough Linen](https://polyhaven.com/a/rough_linen) | colormass 摄影，Rico Cilliers 处理 | 衣物明暗细节，纤维起伏和粗糙度由着色器计算 |
| [Brown Leather](https://polyhaven.com/a/brown_leather) | Rob Tuytel | 肩带和皮具 |
| [Forest Leaves 03](https://polyhaven.com/a/forest_leaves_03) | Dimitrios Savva 摄影，Rob Tuytel 处理 | 在物种原有颜色上增加细小起伏和斑驳，保留活叶色调 |

| 素材 | 通道 | 原文件 MD5 |
| --- | --- | --- |
| brown_leather | Diffuse | 080b3bf1372766ff2c7ff121ed07b5e8 |
| brown_leather | Rough | 0f3a0148c8d2d25fbeca67e64e79bca0 |
| brown_leather | nor_gl | b63ae0121a415c23d74eed0b07fc6065 |
| forest_leaves_03 | Diffuse | d407c7adebb2d943107eb91a30a9f909 |
| forest_leaves_03 | Rough | 6296a37e68d141db6d956fc8705b8e77 |
| forest_leaves_03 | nor_gl | 2ab6164e4eb8116e9209c5af261f22a6 |
| rough_linen | Diffuse | 663db789fb075462b685c1f740e58930 |

## 动物与复测

`src3/wild39.js` 将近景肢体绑定到 Three.js 骨骼。螃蟹每条步足和守宫每条腿各三根骨，树蛙每侧前肢三根骨。树蛙后肢继续使用分段髋、膝、踝关节。解算器对触地和摆动分相处理，限制末端可达距离。螃蟹双钳使用原有关节缓动。它们由生态模拟驱动，没有外部动作文件。

- 雨林缸观察树蛙静息与跃起，靠近林下植物查看叶缘和背光面。可从伙伴菜单骑乘蚂蚁。
- 新沙漠缸有一只成年守宫。已有存档保留原种群。观察转弯、摆尾与足趾。
- 海洋缸观察蟹腿落点和小丑鱼转向时的鳞片反光。
- 在缸外静置，确认导演按钮关闭。切换入缸、按住 Ctrl 下潜、退出，再次确认外部机位稳定。开启导演或主动跟随动物时仍可随目标移动。

## 4.0 公开版更新

`src3/art/Ranger40.blend` 是更新后的角色源工程，沿用上方脚本路径。眼睑跟随头部曲面，在游戏内动态生成。公开版用 `src3/field-palette.js` 在本地绘制五官颜色。`src3/images/ant40.webp`、`src3/images/fly40.webp` 为本项目在雨林场景渲染的实机截图。
