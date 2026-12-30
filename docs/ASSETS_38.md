# 3.8 林间光影 · PC 美术来源

三组贴图来自 [Poly Haven](https://polyhaven.com/)，按 [CC0](https://polyhaven.com/license) 使用。原始 1K JPG 经源站文件校验，保留原分辨率，以 ImageMagick 转为质量 88 的 WebP。颜色使用 sRGB，法线与粗糙度按线性数据采样。构建时全部内嵌，启动时无需访问外部站点。

## [Rock Face 03](https://polyhaven.com/a/rock_face_03)

作者为 Dario Barresi、Rico Cilliers。

| 本地文件 | 来源 JPG 的 MD5 |
| --- | --- |
| [`rock_face_03-Diffuse.webp`](../src3/pbr/rock_face_03-Diffuse.webp) | `e4c34abb1aad5befe12754fad507147a` |
| [`rock_face_03-nor_gl.webp`](../src3/pbr/rock_face_03-nor_gl.webp) | `cbd30858439ece391480c5e67e09de89` |
| [`rock_face_03-Rough.webp`](../src3/pbr/rock_face_03-Rough.webp) | `bbb2c7dafde3f81808fa7404d4527a56` |

## [Forest Ground 04](https://polyhaven.com/a/forest_ground_04)

作者为 Rob Tuytel、Rico Cilliers。

| 本地文件 | 来源 JPG 的 MD5 |
| --- | --- |
| [`forest_ground_04-Diffuse.webp`](../src3/pbr/forest_ground_04-Diffuse.webp) | `6ad9df4d731a238299806f739a26af83` |
| [`forest_ground_04-nor_gl.webp`](../src3/pbr/forest_ground_04-nor_gl.webp) | `a010a0802c2d9a930c6f00d3b1f196d2` |
| [`forest_ground_04-Rough.webp`](../src3/pbr/forest_ground_04-Rough.webp) | `b5c7ba5c16f00261e9a765d52cf7e0ac` |

## [Bark Brown 02](https://polyhaven.com/a/bark_brown_02)

作者为 Rob Tuytel。

| 本地文件 | 来源 JPG 的 MD5 |
| --- | --- |
| [`bark_brown_02-Diffuse.webp`](../src3/pbr/bark_brown_02-Diffuse.webp) | `6669cca520594bdca19f94084984ab72` |
| [`bark_brown_02-nor_gl.webp`](../src3/pbr/bark_brown_02-nor_gl.webp) | `1cad3fe0349a44df2d4d1c2859c79920` |
| [`bark_brown_02-Rough.webp`](../src3/pbr/bark_brown_02-Rough.webp) | `bbcde696e5b9418cdcb2abe638965417` |

## 角色与场景

考察员由项目的 Blender 4.3 脚本生成。网格按骨骼分组，局部遮蔽由 Blender 中的 40 条半球射线逐顶点采样。地形、岩块、倒木轮廓与树冠透光遮罩由游戏程序生成。扫描贴图用于表面细节。
