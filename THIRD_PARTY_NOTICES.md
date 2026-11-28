# Third-Party Notices & Resource Attributions

This file documents all upstream open-source inspirations, npm/Python ecosystems, and external educational resource licenses referenced by **AI Forge V2**.

## 1. Upstream Curriculum Reference (Read-Only Provenance)

- **Repository**: `https://github.com/rohitg00/ai-engineering-from-scratch`
- **Author / Copyright**: `Copyright (c) 2026 Rohit Ghumare`
- **License**: **MIT License**
- **Pinned Commit**: `f5c9b4ac005ef93cc2200b565387f658660859e9`
- **Integration Boundary**:
  - Exactly `542` phase lessons under upstream `phases/` were deterministically cataloged as inert read-only metadata (`translationStatus: "ORIGINAL_ENGLISH"`, `reviewStatus: "UNREVIEWED_IMPORT"`) into `content/imported/` for optional browsing in the `/resources` Reference Library tab.
  - Upstream `manuals/` (specifically `manuals/docker-sandboxes-101/research/sources/LICENSES.md` Section 2.4 proprietary Docker `sbx` excerpts), `.claude/`, `skills/`, `scripts/`, and `.github/` were **explicitly excluded** and never executed.
  - The authored Vietnamese curriculum (`content/lessons/`, `125` core lessons) is kept strictly isolated from `content/imported/`.

## 2. Official Educational Resource Catalog (36 Linked External Sources)

AI Forge V2 links externally (opening in new tabs with `rel="noopener noreferrer"` and strict `https://` validation) rather than redistributing proprietary textbooks or full external sites. Note especially that resources marked **CC BY-NC-SA** carry NonCommercial and ShareAlike obligations if adapted outside personal study:

| ID | Title | Organization | License / Terms | Official URL |
|---|---|---|---|---|
| `src-py-official-tutorial` | The Python Tutorial | Python Software Foundation | PSF License / Zero-Clause BSD (Python Docs) | https://docs.python.org/3/tutorial/ |
| `src-py-cs50p` | CS50's Introduction to Programming with Python (CS50P) | Harvard University (CS50) | Official CS50P course license (`cs50.harvard.edu/python/license/`) | https://cs50.harvard.edu/python/ |
| `src-tool-pro-git` | Pro Git (2nd Edition) | Git Project / Scott Chacon & Ben Straub | **CC BY-NC-SA 3.0** (NonCommercial ShareAlike) | https://git-scm.com/book/en/v2 |
| `src-tool-mit-missing` | The Missing Semester of Your CS Education | MIT CSAIL | **CC BY-NC-SA 4.0** (NonCommercial ShareAlike) | https://missing.csail.mit.edu/ |
| `src-py-exercism` | Exercism Python Track | Exercism | MIT (track exercises) / Exercism Terms | https://exercism.org/tracks/python |
| `src-data-numpy-learn` | NumPy Learn & Quickstart | NumPy Developers (NumFOCUS) | BSD-3-Clause | https://numpy.org/learn/ |
| `src-data-pandas-docs` | pandas User Guide & Getting Started | pandas Development Team (NumFOCUS) | BSD-3-Clause | https://pandas.pydata.org/docs/ |
| `src-data-kaggle-learn` | Kaggle Learn Micro-Courses | Kaggle (Google) | Kaggle Terms of Use | https://www.kaggle.com/learn |
| `src-math-mml-book` | Mathematics for Machine Learning (Deisenroth, Faisal, Ong) | Cambridge University Press / Authors | Free personal PDF / Companion Code (CUP Copyright 2020) | https://mml-book.github.io/ |
| `src-math-3blue1brown` | 3Blue1Brown — Essence of Linear Algebra & Calculus | 3Blue1Brown (Grant Sanderson) | Site Terms (free educational access) | https://www.3blue1brown.com/ |
| `src-math-mit-ocw` | MIT OpenCourseWare (18.06 Linear Algebra & Probability) | MIT OCW | **CC BY-NC-SA 4.0** (NonCommercial ShareAlike) | https://ocw.mit.edu/ |
| `src-ml-google-crash-course` | Google Machine Learning Crash Course | Google for Developers | CC BY 4.0 / Google Developers Site Terms | https://developers.google.com/machine-learning/crash-course |
| `src-ml-sklearn-guide` | scikit-learn User Guide | scikit-learn Developers (INRIA / NumFOCUS) | BSD-3-Clause | https://scikit-learn.org/stable/user_guide.html |
| `src-ml-stanford-cs229` | Stanford CS229: Machine Learning Course Notes | Stanford University | Stanford CS229 educational materials terms | https://cs229.stanford.edu/ |
| `src-dl-d2l` | Dive into Deep Learning (D2L.ai) | Zhang, Lipton, Li, Smola | CC BY-SA 4.0 (text) / MIT (code) | https://d2l.ai/ |
| `src-dl-pytorch-tutorials` | PyTorch Official Tutorials | PyTorch Foundation | BSD-3-Clause | https://pytorch.org/tutorials/ |
| `src-cv-stanford-cs231n` | Stanford CS231n: Deep Learning for Computer Vision | Stanford University | MIT notes repo / Stanford educational use | https://cs231n.stanford.edu/ |
| `src-cv-fastai` | Practical Deep Learning for Coders (fast.ai) | fast.ai (Jeremy Howard) | Apache-2.0 / CC BY | https://course.fast.ai/ |
| `src-cv-torchvision-docs` | TorchVision Official Documentation | PyTorch Foundation | BSD-3-Clause | https://docs.pytorch.org/vision/ |
| `src-vs-faiss` | FAISS (Facebook AI Similarity Search) | Meta AI Research (FAIR) | MIT | https://github.com/facebookresearch/faiss |
| `src-vs-milvus` | Milvus Vector Database Documentation | Zilliz / LF AI & Data (Milvus) | Apache-2.0 / Milvus Docs terms | https://milvus.io/docs |
| `src-vs-openai-clip` | OpenAI CLIP Repository & Paper Reference | OpenAI | MIT | https://github.com/openai/CLIP |
| `src-vs-open-clip` | OpenCLIP (Open Source CLIP Implementations) | ML Foundations | MIT | https://github.com/mlfoundations/open_clip |
| `src-vs-sbert` | SentenceTransformers (SBERT) Documentation | UKPLab / Hugging Face | Apache-2.0 | https://www.sbert.net/ |
| `src-tfm-hf-learn` | Hugging Face Learn (LLM & Computer Vision Courses) | Hugging Face | Apache-2.0 / Hugging Face Terms | https://huggingface.co/learn |
| `src-tfm-hf-transformers` | Hugging Face Transformers Documentation | Hugging Face | Apache-2.0 | https://huggingface.co/docs/transformers/ |
| `src-tfm-illustrated-transformer` | The Illustrated Transformer | Jay Alammar | Author site terms (free educational reading) | https://jalammar.github.io/illustrated-transformer/ |
| `src-tfm-attention-paper` | Attention Is All You Need (Vaswani et al., 2017) | arXiv / Google | arXiv perpetual non-exclusive distribution license | https://arxiv.org/abs/1706.03762 |
| `src-tfm-vit-paper` | An Image is Worth 16x16 Words (Dosovitskiy et al., ICLR 2021) | arXiv / Google Research | arXiv perpetual non-exclusive distribution license | https://arxiv.org/abs/2010.11929 |
| `src-tfm-hf-peft` | Hugging Face PEFT (LoRA) Docs | Hugging Face | Apache-2.0 | https://huggingface.co/docs/peft/ |
| `src-seg-sam` | Segment Anything (SAM) Official Repository | Meta AI Research (FAIR) | Apache-2.0 | https://github.com/facebookresearch/segment-anything |
| `src-seg-nvidia-tao` | NVIDIA TAO Toolkit Overview & Docs | NVIDIA Corporation | NVIDIA Software License Agreement | https://developer.nvidia.com/tao-toolkit |
| `src-seg-nvidia-dev` | NVIDIA Developer Portal (CUDA, TensorRT & AI SDKs) | NVIDIA Corporation | NVIDIA Developer Terms | https://developer.nvidia.com/ |
| `src-dsa-visualgo` | VisuAlgo — Visualising Data Structures & Algorithms | NUS / Steven Halim | VisuAlgo Terms of Use (free academic access) | https://visualgo.net/en |
| `src-dsa-opendatastructures` | Open Data Structures | Pat Morin (Carleton University) | CC BY 2.5 CA | https://opendatastructures.org/ |
| `src-eng-google-tech-writing` | Google Technical Writing Courses for Engineers | Google for Developers | CC BY 4.0 / Google Developers Site Terms | https://developers.google.com/tech-writing |

## 3. Core Runtime Libraries

AI Forge V2 relies on open-source packages declared in `package.json` (`next`, `react`, `dexie`, `zod`, `pyodide`, `@monaco-editor/react`, `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex`, `lucide-react`, `tailwindcss`) and standard Python scientific packages (`numpy`, `torch`, `torchvision`, optional `open-clip-torch`, `faiss-cpu`, `fastapi`).
