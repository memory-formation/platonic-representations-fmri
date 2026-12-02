---
title: "Platonic Representations in the Human Brain: Unsupervised Recovery of Universal Geometry"
authors: ["Pablo Marcos-Manchón", "Rishi Jha", "Lluís Fuentemilla"]
venue: "NeurIPS 2026"
url: "https://memory-formation.github.io/platonic-representations-fmri/"
paper: "https://openreview.net/pdf?id=udfnSh2EHl"
arxiv: "https://arxiv.org/abs/2605.20496"
code: "https://github.com/memory-formation/platonic-representations-fmri"
poster: "https://memory-formation.github.io/platonic-representations-fmri/assets/poster.pdf"
---

# Platonic Representations in the Human Brain: Unsupervised Recovery of Universal Geometry

**Pablo Marcos-Manchón**¹², **Rishi Jha**³, **Lluís Fuentemilla**¹²⁴ · NeurIPS 2026

¹ Dept. of Cognition, Development and Educational Psychology, University of Barcelona ·
² Institute of Neurosciences, University of Barcelona ·
³ Dept. of Computer Science, Cornell University ·
⁴ Bellvitge Institute for Biomedical Research (IDIBELL)

[Paper (PDF)](https://openreview.net/pdf?id=udfnSh2EHl) ·
[arXiv](https://arxiv.org/abs/2605.20496) ·
[Code](https://github.com/memory-formation/platonic-representations-fmri) ·
[NeurIPS poster page](https://neurips.cc/virtual/2026/loc/sydney/poster/148860) ·
[Poster (PDF)](https://memory-formation.github.io/platonic-representations-fmri/assets/poster.pdf) ·
[Interactive page](https://memory-formation.github.io/platonic-representations-fmri/)

> This is the text version of the interactive project page. Figures and widgets are described in words; all numbers are
> the paper's.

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

**TL;DR** Embeddings learned from each brain alone can be translated across people with one orthogonal rotation per
subject, without any paired cross-subject data.

## How it works

An image is seen by two subjects (in the dataset, each subject saw different training images). Each subject's cortical
response goes through that subject's own encoder *f*ₛ into a 128-dimensional embedding space 𝒵⁽ˢ⁾. The two spaces look
unrelated, but one orthogonal rotation per subject (*R*ₛ) brings both into a shared space 𝒵, where the same image from both
brains lands in the same place.

- **Self-supervised encoder.** Each subject saw every training image up to 3 times. The encoder learns to put the repeats
  of the same image together and different images apart. No labels, no other subjects, no AI-model features.
- **Unsupervised rotation.** Subjects saw different training images, so there are no pairs to match. Because the spaces
  have the same shape, the rotation can be found from their geometry alone, then synchronized into one rotation per subject.
- **Shared space.** After rotation, all subjects live in one coordinate system: an image seen by one person can be found
  among the responses of another (R@1 0.82 across 56 subject pairs, chance 0.002).

**Intuition: why one rotation is enough.**

- *Stable signal.* Each encoder keeps the part of a brain's response that is stable across repetitions of the same image.
  Distances in the resulting space capture how that brain relates images to each other.
- *Same shape.* Learned independently, the spaces of different subjects are highly similar: the same clusters (animals,
  food, vehicles, sports) at the same distances from each other. Only the orientation differs, because each encoder picks
  its axes arbitrarily.
- *One rotation.* A rotation changes the orientation but keeps every distance, so one rotation makes the two clouds
  overlap. Because the shape is not symmetric, only one rotation fits, and it can be found by matching shapes, without
  knowing which point corresponds to which.

## The idea

The **Platonic Representation Hypothesis** [1] proposes that AI models trained on different data and objectives converge to
a shared geometry of the world. Its **strong version** [2] goes further: that geometry is enough to translate embeddings
from one model to another without any paired data. Brains learn from the world too. If two people see different images,
can we still map one person's brain activity onto the other's, using nothing but the geometry of each brain's own
responses? Usual approaches to aligning brains need everyone to see the same stimuli (e.g. hyperalignment [3]) or route
activity through the features of an AI model. We use neither.

**Our question: does the Strong Platonic Representation Hypothesis hold for brain data?**

## Problem setup

- **Subjects.** Each subject *s* sees its own set of images; no training image is shared between subjects.
- **Encoders.** A subject encoder *f*ₛ, trained on that subject's data only, maps brain responses to a 128-D embedding space 𝒵⁽ˢ⁾.
- **Goal.** Map every 𝒵⁽ˢ⁾ into one shared space 𝒵, without paired images and without AI-model features.
- **Hypothesis.** Subject spaces are noisy copies of one shared geometry, so they differ by an isometry: one orthogonal
  rotation *R*ₛ per subject, as for AI models [2].

## Data

**Natural Scenes Dataset** [4]: 7T fMRI of 8 subjects, each viewing up to 10,000 natural images from MS-COCO, each image up
to 3 times, across 30–40 sessions. Task: continuous recognition ("Have you seen this image before?"); each image is shown for
3 s followed by 1 s of rest. The paper uses single-trial volumetric betas within *nsdgeneral* (the NSD region covering visual
cortex); the interactive figures use the full cortical surface (fsaverage).

| Split | What | Used for |
|---|---|---|
| Training | each subject's own images, 8,300–9,000 per subject (69,566 in total); none shared between subjects | encoders and alignment |
| Test | 515 images seen 3 times by all 8 subjects | evaluation only |
| Other shared | the rest of NSD's 1,000 shared images (392–485 per subject), not seen 3 times by all | supervised baselines only |

## Method

**A · Self-supervised subject encoder.** For each subject, with repeats *X*₁…*X*ᵣ of the same images treated as views:

1. *Voxel reliability weighting.* γᵥ = 2/(r(r−1)) Σᵢ<ⱼ ρ(Xᵢ[:,v], Xⱼ[:,v]); each voxel is scaled by max(0, γᵥ).
2. *PCA.* Yᵢ = X̃ᵢ P with d_PCA = 768.
3. *Multi-view CCA.* max over {Uᵢ} of Σᵢ<ⱼ ρ(YᵢUᵢ, YⱼUⱼ); the projections are averaged, Z̄_lin = (1/r) Σᵢ Y Uᵢ, and distilled
   into one linear map by ridge regression, W\* = argmin ‖YW − Z̄_lin‖²_F + λ‖W‖²_F.
4. *Nonlinear refinement.* Z = Z_lin + α g_θ(Z_lin), with g_θ an MLP trained with InfoNCE (each repeat must recognise the
   other repeats of its image among the other images of the batch) plus a cosine pull between repeats.

Within-subject R@1 by encoder stage (mean over subjects): reliability + PCA 0.09; PCA + MCCA 0.20; reliability + PCA + MCCA
0.73; PCA + nonlinear 0.60; PCA + MCCA + nonlinear 0.60; reliability + PCA + nonlinear 0.43; full encoder 0.82.

**B · Pairwise translation** (mini-vec2vec [5]), for subjects *s* and *t*, looking for R_{s→t} ∈ O(d) with Z⁽ˢ⁾R_{s→t} ≈ Z⁽ᵗ⁾:

1. *Anchors from geometry.* K-means in each space; clusters are matched by the permutation that best aligns the two
   centroid-similarity matrices (a quadratic assignment problem); pseudo-pairs give a first rotation by orthogonal
   Procrustes, R⁽⁰⁾ = UVᵀ with UΣVᵀ = Z⁽ˢ⁾ᵀ Z̃⁽ᵗ⁾.
2. *Iterative refinement* (like Iterative Closest Point): R⁽ᵏ⁺¹⁾ = Proj_O(d)((1−β)R⁽ᵏ⁾ + βR̂⁽ᵏ⁾).
3. *Selection by cycle consistency.* Several seeds per pair; the chosen set of rotations maximises agreement around every
   triangle of subjects, J = (1/|T|) Σ (1/d) tr((R_{s→t}R_{t→p})ᵀ R_{s→p}), using only the rotation matrices. Each pair is then
   symmetrised, R_{s→t} = Proj_O(d)(½(R_{s→t} + R_{t→s}ᵀ)).

**C · Shared space.** One rotation per subject with R_{s→t} ≈ R_s R_tᵀ (orthogonal synchronization): the top-d eigenvectors
of the block matrix of all pairwise rotations give one block per subject, projected onto O(d); Z⁽ˢ⁾_shared = Z⁽ˢ⁾R_s.

## Exploring the shared space

Asking for f(xᵢ) ≈ f(xⱼ) across repeats removes what changes from one viewing to the next (attention, drift, scanner noise)
and keeps the stable, stimulus-driven part. After alignment, each direction of 𝒵 means the same thing in every subject. Any
further global rotation keeps the alignment but changes which directions are called axes; the page compares seven bases
(the default coordinates returned by the synchronisation, cross-subject consistency (CCA), PCA, varimax, a varimax–consistency hybrid, one-sided ICA and individual differences). Each axis is read through its cortical
pattern (Haufe projection, a_k = cov(X, z_k)/var(z_k)) and the images that score highest and lowest on it: without labels,
axes such as food, close-up faces, large animals, airplanes, landscapes or indoor rooms emerge, with consistent cortical
maps across the eight subjects.

## Evaluation

- **Image retrieval.** Each of the 515 test images is a query, compared by cosine similarity with all 515 candidates.
  **R@1** is the fraction of queries whose correct image is ranked first (chance 0.002); **Mean Rank** is the average rank of
  the correct image (chance 258).
- **RSA.** Correlation between the representational dissimilarity matrices (RDMs) of two repeats (Task 1) or two subjects
  (Task 2).

## Results

**Task 1 · Within-subject retrieval** (one repeat retrieves another among 515 images).

| | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | Mean |
|---|---|---|---|---|---|---|---|---|---|
| R@1 ↑ | 0.99 | 0.98 | 0.75 | 0.79 | 0.87 | 0.83 | 0.72 | 0.62 | **0.82** |
| Mean Rank ↓ | 1.03 | 1.12 | 11.25 | 4.69 | 1.77 | 3.09 | 7.60 | 11.67 | **5.28** |
| RSA ↑ | 0.60 | 0.61 | 0.47 | 0.51 | 0.60 | 0.52 | 0.50 | 0.43 | **0.53** |

Subjects with cleaner data and all 40 sessions (S1, S2) are near ceiling; the noisiest (S8) reaches 0.62.

**Task 2 · Cross-subject translation** (query from one subject, candidates from another; 56 ordered pairs).
Pairwise rotations: R@1 0.78, Mean Rank 2.70, RSA 0.63. Shared space: R@1 0.82, Mean Rank 2.11. Synchronization helps most
for the hardest pairs (worst pair R@1 0.37 → 0.55).

**Baselines · cross-subject retrieval, mean over 56 pairs.**

| Method | Mean Rank ↓ | R@1 ↑ |
|---|---|---|
| fMRI betas + PCA, no alignment | 189.28 | 0.007 |
| fMRI betas + PCA, entropic Gromov–Wasserstein (transductive) | 166.04 | 0.011 |
| Our embeddings, entropic Gromov–Wasserstein (transductive) | 80.96 | 0.465 |
| ViT AugReg-L/16 + ridge (model-guided shared space) | 5.54 | 0.480 |
| CLIP ViT-B/16 + ridge | 6.60 | 0.440 |
| DINOv2 ViT-S/14 + ridge | 7.00 | 0.470 |
| all-MiniLM-L6-v2 + ridge | 7.93 | 0.350 |
| **Ours, unsupervised pairwise rotations** | **2.70** | **0.780** |
| **Ours, unsupervised shared space** | **2.11** | **0.82** |
| Supervised ridge (paired images) | 1.64 | 0.886 |
| Supervised orthogonal Procrustes (paired images) | 1.68 | 0.882 |

**Task 3 · Brains vs. AI models** (final-layer features mapped into each subject's space).

| Model | Semi-orthogonal R@1 | Ridge R@1 |
|---|---|---|
| all-MiniLM-L6-v2 | 0.08 | 0.11 |
| CLIP ViT-B/16 | 0.23 | 0.44 |
| ViT AugReg-L/16 | 0.29 | 0.41 |
| DINOv2 ViT-S/14 | 0.24 | 0.51 |

Brain-to-brain alignment in the shared space reaches R@1 0.82: brains are closer to each other than to models.

**Task 4 · Brain-to-brain reconstruction.** A ridge decoder D_t(z) = zW_t + b_t is trained on subject *t* only and fed
another subject's aligned test embeddings, X̂_{s→t} = D_t(Z⁽ˢ⁾_test R_s). Across the 28 cross-subject evaluations, the mean
voxel-wise correlation is 0.350 ± 0.038, against 0.431 ± 0.046 within subject: about 81% is retained.

## Conclusions

- A self-supervised encoder learns subject-specific fMRI embeddings from repeated presentations of the same images, using
  each subject's own data only.
- Independently learned embeddings can be translated across subjects with unsupervised orthogonal rotations, without
  paired cross-subject samples or intermediate model representations.
- Synchronizing the pairwise rotations into a single shared latent space further improves retrieval: the pairwise
  translations are mutually compatible with a common coordinate system.
- The shared space transfers across people: a decoder trained on one subject predicts another subject's voxel responses
  from aligned embeddings without refitting, keeping about 81% of the within-subject accuracy.
- AI models predict brain embeddings under flexible linear maps, but are less geometrically aligned with brains than
  brains are with each other.

*Limitations.* One encoder architecture and objective; high-quality 7T fMRI with repeated presentations; natural images
only.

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

## References

1. M. Huh, B. Cheung, T. Wang, P. Isola. The Platonic Representation Hypothesis. ICML, 2024. https://arxiv.org/abs/2405.07987
2. R. Jha, C. Zhang, V. Shmatikov, J. X. Morris. Harnessing the Universal Geometry of Embeddings. NeurIPS, 2025. https://arxiv.org/abs/2505.12540
3. J. V. Haxby et al. A common, high-dimensional model of the representational space in human ventral temporal cortex. Neuron 72(2), 2011. https://doi.org/10.1016/j.neuron.2011.08.026
4. E. J. Allen et al. A massive 7T fMRI dataset to bridge cognitive neuroscience and artificial intelligence. Nature Neuroscience 25, 2022. https://doi.org/10.1038/s41593-021-00962-x
5. G. Dar. mini-vec2vec: Scaling universal geometry alignment with linear transformations. arXiv:2510.02348, 2026. https://arxiv.org/abs/2510.02348
6. T.-Y. Lin et al. Microsoft COCO: Common objects in context. ECCV, 2014.
7. B. Fischl et al. High-resolution intersubject averaging and a coordinate system for the cortical surface. Human Brain Mapping 8(4), 1999.
8. J. R. Kettenring. Canonical analysis of several sets of variables. Biometrika 58(3), 1971.
9. A. Tenenhaus, M. Tenenhaus. Regularized generalized canonical correlation analysis. Psychometrika 76, 2011.
10. A. van den Oord, Y. Li, O. Vinyals. Representation learning with contrastive predictive coding. arXiv:1807.03748, 2018.
11. P. H. Schönemann. A generalized solution of the orthogonal Procrustes problem. Psychometrika 31, 1966.
12. P. J. Besl, N. D. McKay. A method for registration of 3-D shapes. IEEE TPAMI 14(2), 1992.
13. A. Singer. Angular synchronization by eigenvectors and semidefinite programming. Applied and Computational Harmonic Analysis 30(1), 2011.
14. L. Wang, A. Singer. Exact and stable recovery of rotations for robust synchronization. Information and Inference 2(2), 2013.
15. S. Haufe et al. On the interpretation of weight vectors of linear models in multivariate neuroimaging. NeuroImage 87, 2014.
16. H. F. Kaiser. The varimax criterion for analytic rotation in factor analysis. Psychometrika 23, 1958.
17. A. Hyvärinen. Fast and robust fixed-point algorithms for independent component analysis. IEEE Transactions on Neural Networks 10(3), 1999.
18. M. F. Glasser et al. A multi-modal parcellation of human cerebral cortex. Nature 536, 2016.
19. N. Kriegeskorte, M. Mur, P. A. Bandettini. Representational similarity analysis: connecting the branches of systems neuroscience. Frontiers in Systems Neuroscience 2, 2008.
20. G. Peyré, M. Cuturi, J. Solomon. Gromov–Wasserstein averaging of kernel and distance matrices. ICML, 2016.
21. M. Oquab et al. DINOv2: Learning robust visual features without supervision. TMLR, 2024.
22. A. Radford et al. Learning transferable visual models from natural language supervision. ICML, 2021.
23. A. Steiner et al. How to train your ViT? Data, augmentation, and regularization in vision transformers. TMLR, 2022.
24. N. Reimers, I. Gurevych. Sentence-BERT: Sentence embeddings using Siamese BERT-networks. EMNLP, 2019.

Funded by MICIU/AEI, projects PID2022-140426NB-I00 and PID2025-170225NB-I00, co-funded by ERDF, and the CERCA Programme,
Generalitat de Catalunya.
