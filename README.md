<h1 align="center">
  Closer from Afar: Tackling Texture Smearing<br/>
  in Realistic Portrait Restoration
</h1>

<p align="center">
  <a href="https://github.com/gobunu">Jue Gong</a>,
  <a href="https://github.com/littletoilet">Zihan Zhou</a>,
  Kaidi Chen,
  <a href="https://github.com/jkwang28">Jingkai Wang</a>,
  <a href="https://zhengchen1999.github.io/">Zheng Chen</a>,
  <a href="https://yulunzhang.com/">Yulun Zhang</a>
</p>

<p align="center">
  <strong>CloserFace</strong> is a one-step diffusion framework for realistic portrait restoration under texture smearing and complex imaging degradations.
</p>

<p align="center">
  <a href="https://gobunu.github.io/CloserFace/">
    <img src="https://img.shields.io/endpoint.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fgobunu%2FCloserFace%2Fmain%2Fimages%2Fcloserface_page_badge.json&amp;cacheSeconds=300" alt="CloserFace project page"/>
  </a>
  <a href="https://arxiv.org/abs/2612.04102">
    <img src="https://img.shields.io/badge/Paper-arXiv-red?logo=arxiv&logoSvg" alt="arXiv"/>
  </a>
  <a href="https://github.com/gobunu/CloserFace/releases/download/Paper/main.pdf">
    <img src="https://img.shields.io/badge/Paper-PDF-red.svg" alt="Paper PDF"/>
  </a>
  <a href="https://github.com/gobunu/CloserFace/releases/download/Paper/supp.pdf">
    <img src="https://img.shields.io/badge/Supplementary_material-Paper-orange.svg" alt="Supplementary material"/>
  </a>
  <a href="https://github.com/gobunu/CloserFace/releases">
    <img src="https://img.shields.io/github/downloads/gobunu/CloserFace/total.svg" alt="GitHub downloads"/>
  </a>
  <a href="https://github.com/gobunu/CloserFace">
    <img src="https://visitor-badge.laobi.icu/badge?page_id=gobunu.CloserFace&right_color=violet" alt="Visitors"/>
  </a>
  <a href="https://github.com/gobunu/CloserFace">
    <img src="https://img.shields.io/github/stars/gobunu/CloserFace?style=social" alt="GitHub stars"/>
  </a>
</p>

#### 🔥🔥🔥 News

- The code and pretrained models are coming soon.

---

> **Abstract:** Degraded face images often undergo restoration before reaching users, particularly in smartphone photography with high-magnification digital zoom. This processing can reduce noise and blur while leaving missing details, texture smearing, and other artifacts. We propose **CloserFace**, a one-step diffusion framework trained with restoration-augmented degradations that model these effects. Dual-granularity visual guidance (DGVG) combines global appearance and structural cues with local patch information for texture reconstruction. An additive reference-conditioning design enables a shared backbone to support both reference-free and reference-guided restoration. We further introduce **AfarFace**, a paired smartphone benchmark that captures practical imaging and on-device processing conditions. Experiments on established benchmarks and AfarFace demonstrate improved portrait restoration quality.

## <a name="method"></a>🧩 Method

<p align="center">
  <img src="images/framework.png" alt="Overview of the CloserFace framework and dual-granularity visual guidance" width="100%"/>
</p>

<p align="center">
  <em>Overview of CloserFace. Global and local visual prompts guide a one-step diffusion backbone, with additive conditioning for optional reference images.</em>
</p>

---

## <a name="visual-examples"></a>🖼️ Visual Examples

<div align="center">

<table>
  <tr>
    <th align="center">AfarFace</th>
    <th align="center">Real-world</th>
    <th align="center">CelebA / ReFace</th>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="images/showcase/afarface_01608.png"><img src="images/showcase/afarface_01608.png" width="300" alt="CloserFace: AfarFace, degraded input and restored result"/></a>
    </td>
    <td align="center" width="33%">
      <a href="images/showcase/real_world_C087.png"><img src="images/showcase/real_world_C087.png" width="300" alt="CloserFace: Real-world, degraded input and restored result"/></a>
    </td>
    <td align="center" width="33%">
      <a href="images/showcase/celeba_12724.png"><img src="images/showcase/celeba_12724.png" width="300" alt="CloserFace: CelebA / ReFace, degraded input and restored result"/></a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="images/showcase/afarface_11057.png"><img src="images/showcase/afarface_11057.png" width="300" alt="CloserFace: AfarFace, degraded input and restored result"/></a>
    </td>
    <td align="center" width="33%">
      <a href="images/showcase/real_world_C170.png"><img src="images/showcase/real_world_C170.png" width="300" alt="CloserFace: Real-world, degraded input and restored result"/></a>
    </td>
    <td align="center" width="33%">
      <a href="images/showcase/reface_443.png"><img src="images/showcase/reface_443.png" width="300" alt="CloserFace: CelebA / ReFace, degraded input and restored result"/></a>
    </td>
  </tr>
</table>

</div>

<p align="center"><em>Representative reference-guided restoration results. Each pair shows the degraded input and the CloserFace output.</em></p>

---

## <a name="todo"></a>⚒️ TODO

- [ ] Release code.
- [ ] Release pretrained models.

## 🔗 Contents

- [x] [Method](#method)
- [x] [Visual Examples](#visual-examples)
- [ ] [Code and pretrained models](#todo)
- [x] [Results](#results)
- [x] [Citation](#citation)

## <a name="results"></a>🔎 Results

Quantitative tables and qualitative figures from the main paper and supplementary material.

<details>
<summary><strong>Quantitative comparisons</strong> (click to expand)</summary>

<p align="center">
  <img src="images/paper/main_table_1.png" width="100%" alt="Table 1 (main paper): ReFace-Test and CelebA-Test-Ref."/>
</p>

<p align="center">
  <img src="images/paper/main_table_2.png" width="100%" alt="Table 2 (main paper): AfarFace and a real-world test set."/>
</p>

<p align="center">
  <img src="images/paper/supp_table_1.png" width="62%" alt="Table 1 (supplementary material): official and retrained baselines on AfarFace."/>
</p>

</details>

<details open>
<summary><strong>Visual comparisons (main paper)</strong> (click to expand)</summary>

<p align="center">
  <img src="images/paper/main_figure_6.png" width="100%" alt="Figure 6: reference-guided qualitative comparisons on CelebA-Test-Ref, ReFace-Test, AfarFace, and a real-world test set."/>
</p>

</details>

<details>
<summary><strong>More comparisons on AfarFace</strong> (click to expand)</summary>

<p align="center">
  <img src="images/paper/supp_figure_9.png" width="100%" alt="Figure 9 (supplementary material)."/>
</p>

<p align="center">
  <img src="images/paper/supp_figure_10.png" width="100%" alt="Figure 10 (supplementary material)."/>
</p>

</details>

<details>
<summary><strong>More comparisons on real-world images</strong> (click to expand)</summary>

<p align="center">
  <img src="images/paper/supp_figure_11.png" width="100%" alt="Figure 11 (supplementary material)."/>
</p>

<p align="center">
  <img src="images/paper/supp_figure_12.png" width="100%" alt="Figure 12 (supplementary material)."/>
</p>

</details>

<details>
<summary><strong>More comparisons on CelebA-Test-Ref</strong> (click to expand)</summary>

<p align="center">
  <img src="images/paper/supp_figure_5.png" width="100%" alt="Figure 5 (supplementary material)."/>
</p>

<p align="center">
  <img src="images/paper/supp_figure_6.png" width="100%" alt="Figure 6 (supplementary material)."/>
</p>

</details>

<details>
<summary><strong>More comparisons on ReFace-Test</strong> (click to expand)</summary>

<p align="center">
  <img src="images/paper/supp_figure_7.png" width="100%" alt="Figure 7 (supplementary material)."/>
</p>

<p align="center">
  <img src="images/paper/supp_figure_8.png" width="100%" alt="Figure 8 (supplementary material)."/>
</p>

</details>

## <a name="citation"></a>📎 Citation

If you find this work helpful in your research, please cite the following paper.

```bibtex
@article{gong2026closerface,
    title={{Closer from Afar: Tackling Texture Smearing in Realistic Portrait Restoration}},
    author={Gong, Jue and Zhou, Zihan and Chen, Kaidi and Wang, Jingkai and Chen, Zheng and Zhang, Yulun},
    journal={arXiv preprint 2612.04102},
    year={2026}
}
```
