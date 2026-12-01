# Platonic Representations in the Human Brain: Unsupervised Recovery of Universal Geometry

[![NeurIPS 2026](https://img.shields.io/badge/NeurIPS-2026-1f3b73)](https://neurips.cc/virtual/2026/loc/sydney/poster/148860)
[![Project page](https://img.shields.io/badge/Project-page-68904c)](https://memory-formation.github.io/platonic-representations-fmri/)
[![Paper](https://img.shields.io/badge/Paper-OpenReview-8c1515)](https://openreview.net/forum?id=udfnSh2EHl)
[![arXiv](https://img.shields.io/badge/arXiv-2605.20496-b31b1b)](https://arxiv.org/abs/2605.20496)
[![Python 3.10+](https://img.shields.io/badge/python-3.10%2B-blue.svg)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey.svg)](LICENSE)

**Pablo Marcos-Manchón**, **Rishi Jha**, **Lluís Fuentemilla**
University of Barcelona · Cornell University · IDIBELL

**[Project page](https://memory-formation.github.io/platonic-representations-fmri/)** ·
**[Paper](https://openreview.net/pdf?id=udfnSh2EHl)** ·
**[arXiv](https://arxiv.org/abs/2605.20496)** ·
**[NeurIPS poster](https://neurips.cc/virtual/2026/loc/sydney/poster/148860)** ·
**[Poster (PDF)](https://memory-formation.github.io/platonic-representations-fmri/assets/poster.pdf)**

> **TL;DR** Embeddings learned from each human brain alone can be translated across people with **one orthogonal
> rotation per subject**, without any paired cross-subject data.

![AI models and human brains, each mapped into one shared space by one rotation](assets/concept_light.png)

AI models trained on different data can be translated through a shared space without paired data (Strong Platonic
Representation Hypothesis). We do the same for human brains: each subject saw different images, and one unsupervised
rotation per subject maps its embeddings into a shared space 𝒵.

## Abstract

The Strong Platonic Representation Hypothesis suggests that representational convergence in artificial neural networks can
be harnessed constructively: embeddings can be translated across models through a universal latent space without paired
data. We ask whether an analogous geometry can be recovered across human brains. Using fMRI data from the Natural Scenes
Dataset, we propose a self-supervised encoder that learns subject-specific embeddings from brain data alone by exploiting
repeated stimulus presentations. We show that these independently learned spaces can be translated across subjects using
unsupervised orthogonal rotations, without paired cross-subject samples or intermediate model representations.
Synchronizing pairwise rotations into a single shared latent space further improves cross-subject retrieval. These results
provide evidence for a shared geometry in learned representations of human visual responses: subject-specific fMRI
embeddings can be aligned across individuals within a common coordinate system.

## Method

![Method overview](assets/overview_light.png)

**(A) Subject encoder.** For each subject, fMRI responses are mapped into a low-dimensional embedding space using voxel
reliability weighting, PCA and multi-view CCA (MCCA), followed by a residual nonlinear refinement trained from repeated
stimulus presentations.
**(B) Pairwise brain-to-brain translation.** Independently learned subject embeddings are translated between subject pairs
by estimating orthogonal rotations $R_{s\rightarrow t}$ from geometry-derived pseudo-correspondences.
**(C) Shared latent space.** Pairwise rotations are synchronized to recover one orthogonal transformation $R_s$ per
subject, mapping all subject embeddings into a common space.

## Key results

Each test image seen by one subject is used as a query to find the same image among the 515 test images seen by another
subject (or by the same subject in another repeat).

![Retrieval task and real cross-subject examples: success, near miss and failure](assets/retrieval_light.png)

Retrieval among the 515 shared test images (chance: R@1 0.002, Mean Rank 258).

| Setting | R@1 ↑ | Mean Rank ↓ |
|---|---|---|
| Within subject (one repeat retrieves another), mean of 8 subjects | 0.82 | 5.28 |
| Across subjects, unsupervised pairwise rotations (56 pairs) | 0.78 | 2.70 |
| Across subjects, unsupervised shared space (one rotation per subject) | **0.82** | **2.11** |
| Across subjects, best AI-model-guided shared space (ViT AugReg-L/16 + ridge) | 0.48 | 5.54 |
| Across subjects, supervised ridge with paired images (reference) | 0.886 | 1.64 |

A decoder trained on one subject predicts another subject's voxel responses from aligned embeddings without refitting,
keeping about 81% of the within-subject accuracy (r = 0.350 vs. 0.431). See the
[project page](https://memory-formation.github.io/platonic-representations-fmri/) for interactive figures.

## Installation

```bash
git clone https://github.com/memory-formation/platonic-representations-fmri.git
cd platonic-representations-fmri
pip install -e .
```

Requires Python 3.10+ and PyTorch (a GPU is recommended for the encoders and the alignment).

## Data

This project uses the **Natural Scenes Dataset (NSD)** (Allen et al., 2022). Download it from the official open repository
after accepting the dataset terms and conditions: <https://registry.opendata.aws/nsd/>.

1. Set the local paths to the NSD data in [`src/fmri_mapping/io/nsd.py`](src/fmri_mapping/io/nsd.py).
2. Extract the beta responses for a given ROI/parcellation with
   [`scripts/0_nsd_organize_betas.py`](scripts/0_nsd_organize_betas.py).

In the paper we use the **volumetric 1 mm GLM beta estimates** and the **nsdgeneral** ROI mask.
Each subject's encoder and alignment use only that subject's own (non-shared) images; the 515 images seen three times by all
eight subjects are used only for evaluation.

## Main pipeline

| Step | Script | What it does |
|---|---|---|
| 1 | [`scripts/1_within_subject_linear.py`](scripts/1_within_subject_linear.py) | Linear subject encoder: voxel reliability weighting, PCA and MCCA. Saves the learned matrices and embeddings per subject. |
| 2 | [`scripts/2_within_subject_mlp.py`](scripts/2_within_subject_mlp.py) | Residual MLP refinement with repetition-based self-supervision (InfoNCE + cosine pull). Saves the final encoder and embeddings. |
| 3 | [`scripts/3_standarize_embeddings.py`](scripts/3_standarize_embeddings.py) | Standardizes the embeddings and averages repeated presentations (one representation per image). |
| 4 | [`scripts/4_mini_vec2vec_alignment.py`](scripts/4_mini_vec2vec_alignment.py) | Unsupervised pairwise translation (mini-vec2vec): pairwise orthogonal rotations between subjects. |
| 5 | [`notebooks/1_pairwise_and_global_alignment.ipynb`](notebooks/1_pairwise_and_global_alignment.ipynb) | Loads the pairwise rotations, evaluates pairwise translation and performs orthogonal synchronization to recover one rotation per subject (shared latent space). |

The default parameters correspond to the main experiments reported in the paper. Scripts save intermediate `.pt` files
used by later stages.

### Additional analyses

- [`scripts/1b_within_subject_linear_save_steps.py`](scripts/1b_within_subject_linear_save_steps.py) and
  [`notebooks/evaluate_ablations_encoder.ipynb`](notebooks/evaluate_ablations_encoder.ipynb): encoder-stage ablations.
- [`notebooks/within-subject-encoder.ipynb`](notebooks/within-subject-encoder.ipynb): within-subject evaluation.
- [`scripts/baselines_encoder/`](scripts/baselines_encoder): encoder baselines (CCA, GCCA, MCCA, Deep CCA, split-AE CCA,
  linear maps from vision and language features).
- [`scripts/5_mini_vec2vec_alignment_models.py`](scripts/5_mini_vec2vec_alignment_models.py) and
  [`scripts/generate_language_embeddings.py`](scripts/generate_language_embeddings.py): brain–model alignment.
- [`notebooks/ot_alignments.ipynb`](notebooks/ot_alignments.ipynb): optimal-transport (Gromov–Wasserstein) baselines.
- [`notebooks/rsa_pre_alignment.ipynb`](notebooks/rsa_pre_alignment.ipynb) and
  [`notebooks/confounds_correlations.ipynb`](notebooks/confounds_correlations.ipynb): RSA and confound analyses.

## Repository structure

```
src/fmri_mapping/   library: NSD loading (io/), encoders, losses and evaluation (embedding/), utilities
scripts/           main pipeline (0–5), baselines and launch scripts
notebooks/         alignment, synchronization, ablations and analyses
assets/            overview figure and example embeddings
docs/              project page (GitHub Pages)
```

## Citation

```bibtex
@inproceedings{marcosmanchon2026platonic,
  title     = {Platonic Representations in the Human Brain:
               Unsupervised Recovery of Universal Geometry},
  author    = {Marcos-Manch{\'o}n, Pablo and Jha, Rishi and Fuentemilla, Llu{\'i}s},
  booktitle = {Advances in Neural Information Processing Systems},
  year      = {2026},
  eprint    = {2605.20496},
  archivePrefix = {arXiv},
  url       = {https://openreview.net/forum?id=udfnSh2EHl}
}
```

## Acknowledgments

Funded by MICIU/AEI, projects PID2022-140426NB-I00 and PID2025-170225NB-I00, co-funded by ERDF, and the CERCA Programme,
Generalitat de Catalunya. We thank the Natural Scenes Dataset team for making the data openly available.

## License

[MIT](LICENSE)
