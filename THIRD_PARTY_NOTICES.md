# Third-Party Notices & Resource Attributions

This file documents all upstream open-source inspirations, bundled static/font/runtime assets, npm/Python ecosystems, and external educational resource licenses referenced by **AI Forge V3**.

## 1. Upstream Curriculum Reference (Read-Only Provenance)

- **Repository**: `https://github.com/rohitg00/ai-engineering-from-scratch`
- **Author / Copyright**: `Copyright (c) 2026 Rohit Ghumare`
- **License**: **MIT License**
- **Pinned Commit**: `f5c9b4ac005ef93cc2200b565387f658660859e9`
- **Integration Boundary**:
  - Exactly `542` phase lessons under upstream `phases/` were deterministically cataloged as inert read-only metadata (`translationStatus: "ORIGINAL_ENGLISH"`, `reviewStatus: "UNREVIEWED_IMPORT"`) into `content/imported/` for optional local browsing in the `/resources` Reference Library tab (excluded when building public web bundles via `AI_FORGE_WEB_PUBLIC=1`).
  - Upstream `manuals/` (specifically `manuals/docker-sandboxes-101/research/sources/LICENSES.md` Section 2.4 proprietary Docker `sbx` excerpts), `.claude/`, `skills/`, `scripts/`, and `.github/` were **explicitly excluded** and never executed.
  - The authored Vietnamese curriculum (`content/lessons/`, `135` active lessons across Core + Track A + Track B + Track DA) is kept strictly isolated from `content/imported/`.

## 2. Official Educational Resource Catalog (50 Linked External Sources)

AI Forge V3 links externally (opening in new tabs with `rel="noopener noreferrer"` and strict `https://` validation) rather than redistributing proprietary textbooks or full external sites. Note especially that resources marked **CC BY-NC-SA** carry NonCommercial and ShareAlike obligations if adapted outside personal study:

| ID | Title | Organization | License / Terms | Official URL |
|---|---|---|---|---|
| `src-py-official-tutorial` | The Python Tutorial | Python Software Foundation | PSF License / Zero-Clause BSD (Python Docs) | https://docs.python.org/3/tutorial/ |
| `src-py-cs50p` | CS50's Introduction to Programming with Python (CS50P) | Harvard University (CS50) | See official CS50P course license page (cs50.harvard.edu/python/license/) | https://cs50.harvard.edu/python/ |
| `src-tool-pro-git` | Pro Git (2nd Edition) | Git Project / Scott Chacon & Ben Straub | CC BY-NC-SA 3.0 | https://git-scm.com/book/en/v2 |
| `src-tool-mit-missing` | The Missing Semester of Your CS Education | MIT CSAIL | CC BY-NC-SA 4.0 | https://missing.csail.mit.edu/ |
| `src-py-exercism` | Exercism Python Track | Exercism | MIT (curriculum/track exercises) / See Exercism Terms | https://exercism.org/tracks/python |
| `src-data-numpy-learn` | NumPy Learn & Quickstart | NumPy Developers (NumFOCUS) | BSD-3-Clause (NumPy) | https://numpy.org/learn/ |
| `src-data-pandas-docs` | pandas User Guide & Getting Started | pandas Development Team (NumFOCUS) | BSD-3-Clause (pandas) | https://pandas.pydata.org/docs/ |
| `src-data-kaggle-learn` | Kaggle Learn Micro-Courses | Kaggle (Google) | See Kaggle Terms of Use | https://www.kaggle.com/learn |
| `src-math-mml-book` | Mathematics for Machine Learning (Deisenroth, Faisal, Ong) | Cambridge University Press / Authors (mml-book) | Free PDF / Companion Code (Copyright 2020 Cambridge University Press / Authors) | https://mml-book.github.io/ |
| `src-math-3blue1brown` | 3Blue1Brown — Essence of Linear Algebra & Calculus | 3Blue1Brown (Grant Sanderson) | See 3Blue1Brown site terms (free educational access) | https://www.3blue1brown.com/ |
| `src-math-mit-ocw` | MIT OpenCourseWare (18.06 Linear Algebra & Probability) | Massachusetts Institute of Technology (MIT OCW) | CC BY-NC-SA 4.0 (MIT OpenCourseWare) | https://ocw.mit.edu/ |
| `src-ml-google-crash-course` | Google Machine Learning Crash Course | Google for Developers | CC BY 4.0 / Google Developers Site Terms | https://developers.google.com/machine-learning/crash-course |
| `src-ml-sklearn-guide` | scikit-learn User Guide | scikit-learn Developers (INRIA / NumFOCUS) | BSD-3-Clause (scikit-learn) | https://scikit-learn.org/stable/user_guide.html |
| `src-ml-stanford-cs229` | Stanford CS229: Machine Learning Course Notes | Stanford University | See Stanford CS229 course materials terms | https://cs229.stanford.edu/ |
| `src-dl-d2l` | Dive into Deep Learning (D2L.ai) | Aston Zhang, Zachary C. Lipton, Mu Li, Alexander J. Smola | CC BY-SA 4.0 (text) / MIT (code) | https://d2l.ai/ |
| `src-dl-pytorch-tutorials` | PyTorch Official Tutorials | PyTorch Foundation (Linux Foundation) | BSD-3-Clause (PyTorch) | https://pytorch.org/tutorials/ |
| `src-cv-stanford-cs231n` | Stanford CS231n: Deep Learning for Computer Vision | Stanford University | See Stanford CS231n course notes license (MIT notes repo / Stanford educational use) | https://cs231n.stanford.edu/ |
| `src-cv-fastai` | Practical Deep Learning for Coders (fast.ai) | fast.ai (Jeremy Howard) | Apache-2.0 / CC BY (see fast.ai repo terms) | https://course.fast.ai/ |
| `src-cv-torchvision-docs` | TorchVision Official Documentation | PyTorch Foundation | BSD-3-Clause (torchvision) | https://docs.pytorch.org/vision/ |
| `src-vs-faiss` | FAISS (Facebook AI Similarity Search) | Meta AI Research (FAIR) | MIT | https://github.com/facebookresearch/faiss |
| `src-vs-milvus` | Milvus Vector Database Documentation | Zilliz / LF AI & Data (Milvus) | Apache-2.0 (Milvus codebase) / See Milvus Docs terms | https://milvus.io/docs |
| `src-vs-openai-clip` | OpenAI CLIP Repository & Paper Reference | OpenAI | MIT | https://github.com/openai/CLIP |
| `src-vs-open-clip` | OpenCLIP (Open Source CLIP Implementations) | ML Foundations | MIT | https://github.com/mlfoundations/open_clip |
| `src-vs-sbert` | SentenceTransformers (SBERT) Documentation | UKPLab / Hugging Face (Sentence Transformers) | Apache-2.0 | https://www.sbert.net/ |
| `src-tfm-hf-learn` | Hugging Face Learn (LLM & Computer Vision Courses) | Hugging Face | Apache-2.0 (course notebooks/code) / See Hugging Face Terms | https://huggingface.co/learn |
| `src-tfm-hf-transformers` | Hugging Face Transformers Documentation | Hugging Face | Apache-2.0 (transformers) | https://huggingface.co/docs/transformers/ |
| `src-tfm-illustrated-transformer` | The Illustrated Transformer | Jay Alammar | See author's site terms (free educational reading) | https://jalammar.github.io/illustrated-transformer/ |
| `src-tfm-attention-paper` | Attention Is All You Need (Vaswani et al., 2017) | arXiv / Google Brain & Research | arXiv.org perpetual non-exclusive license to distribute | https://arxiv.org/abs/1706.03762 |
| `src-tfm-vit-paper` | An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale (Dosovitskiy et al., ICLR 2021) | arXiv / Google Research Brain Team | arXiv.org perpetual non-exclusive license to distribute | https://arxiv.org/abs/2010.11929 |
| `src-tfm-hf-peft` | Hugging Face PEFT (LoRA / Parameter-Efficient Fine-Tuning) Docs | Hugging Face | Apache-2.0 (peft) | https://huggingface.co/docs/peft/ |
| `src-seg-sam` | Segment Anything (SAM) Official Repository | Meta AI Research (FAIR) | Apache-2.0 | https://github.com/facebookresearch/segment-anything |
| `src-seg-nvidia-tao` | NVIDIA TAO Toolkit Official Overview & Docs | NVIDIA Corporation | NVIDIA Software License Agreement / Product-Specific Terms | https://developer.nvidia.com/tao-toolkit |
| `src-seg-nvidia-dev` | NVIDIA Developer Portal (CUDA, TensorRT & AI SDKs) | NVIDIA Corporation | NVIDIA Developer Terms | https://developer.nvidia.com/ |
| `src-dsa-visualgo` | VisuAlgo — Visualising Data Structures & Algorithms | National University of Singapore (NUS / Steven Halim) | See VisuAlgo Terms of Use (free academic/educational access) | https://visualgo.net/en |
| `src-dsa-opendatastructures` | Open Data Structures (Pat Morin) | Pat Morin (Carleton University) | CC BY 2.5 CA (Open Data Structures) | https://opendatastructures.org/ |
| `src-eng-google-tech-writing` | Google Technical Writing Courses for Engineers | Google for Developers | CC BY 4.0 / Google Developers Site Terms | https://developers.google.com/tech-writing |
| `src-viz-matplotlib-docs` | Matplotlib Official User Guide & Tutorials | Matplotlib Development Team (NumFOCUS) | Matplotlib License (PSF-based) / BSD-compatible | https://matplotlib.org/stable/users/index.html |
| `src-api-fastapi-docs` | FastAPI Official Documentation (Pydantic v2, Lifespan & Testing) | FastAPI / Sebastián Ramírez | MIT | https://fastapi.tiangolo.com/ |
| `src-sec-owasp-llm` | OWASP Top 10 for Large Language Model Applications | OWASP Foundation | CC BY-SA 4.0 (OWASP) | https://owasp.org/www-project-top-10-for-large-language-model-applications/ |
| `src-cv-resnet-paper` | Deep Residual Learning for Image Recognition (He et al., CVPR 2016) | arXiv / Microsoft Research | arXiv.org perpetual non-exclusive license to distribute | https://arxiv.org/abs/1512.03385 |
| `src-cv-unet-paper` | U-Net: Convolutional Networks for Biomedical Image Segmentation (Ronneberger et al., MICCAI 2015) | arXiv / University of Freiburg | arXiv.org perpetual non-exclusive license to distribute | https://arxiv.org/abs/1505.04597 |
| `src-vs-clip-paper` | Learning Transferable Visual Models From Natural Language Supervision (CLIP — Radford et al., ICML 2021) | arXiv / OpenAI | arXiv.org perpetual non-exclusive license to distribute | https://arxiv.org/abs/2103.00020 |
| `src-rag-lewis-paper` | Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks (Lewis et al., NeurIPS 2020) | arXiv / Meta AI Research & UCL | arXiv.org perpetual non-exclusive license to distribute | https://arxiv.org/abs/2005.11401 |
| `src-tfm-lora-paper` | LoRA: Low-Rank Adaptation of Large Language Models (Hu et al., ICLR 2022) | arXiv / Microsoft Corporation | arXiv.org perpetual non-exclusive license to distribute | https://arxiv.org/abs/2106.09685 |
| `src-seg-sam-paper` | Segment Anything (Kirillov et al., ICCV 2023) | arXiv / Meta AI Research (FAIR) | arXiv.org perpetual non-exclusive license to distribute | https://arxiv.org/abs/2304.02643 |
| `src-sql-sqlite-window` | SQLite Official Documentation — Window Functions & CTEs | SQLite Consortium | Public Domain (SQLite Documentation) | https://www.sqlite.org/windowfunctions.html |
| `src-py-sqlite3-docs` | Python Standard Library — sqlite3 DB-API 2.0 Interface | Python Software Foundation | PSF License / Zero-Clause BSD | https://docs.python.org/3/library/sqlite3.html |
| `src-bi-ms-star-schema` | Understand Star Schema and the Importance for Power BI | Microsoft Learn (Power BI Guidance) | Microsoft Learn Documentation Terms / CC-BY 4.0 code samples | https://learn.microsoft.com/en-us/power-bi/guidance/star-schema |
| `src-stats-scipy-docs` | SciPy Statistical Functions (scipy.stats) Reference Guide | SciPy Community | BSD-3-Clause | https://docs.scipy.org/doc/scipy/reference/stats.html |
| `src-ai-mcp-spec` | Model Context Protocol (MCP) — Architecture & Tool Calling Introduction | Model Context Protocol Specification | MIT / Open Specification | https://modelcontextprotocol.io/introduction |

## 3. Bundled Fonts, Browser WASM/Editor Assets & Brand Artwork

- **Typography (`src/app/fonts/`)**:
  - **Be Vietnam Pro** (`BeVietnamPro-*.woff2`) — Copyright Be Vietnam Pro Project Authors, licensed under the **SIL Open Font License 1.1 (OFL-1.1)**.
  - **JetBrains Mono** (`JetBrainsMono-*.woff2`) — Copyright JetBrains s.r.o., licensed under the **SIL Open Font License 1.1 (OFL-1.1)**.
- **Math Typesetting (`katex@0.16.47`)**:
  - KaTeX CSS, fonts, and rendering engine — Copyright Khan Academy, licensed under the **MIT License** (KaTeX fonts under **SIL OFL 1.1**).
- **In-Browser Python Runtime (`public/pyodide/`, `pyodide@0.29.5`)**:
  - Pyodide WebAssembly CPython 3.13 (cp313) runtime — **Mozilla Public License 2.0 (MPL-2.0)** and **Python Software Foundation License (PSF-2.0)**.
  - Bundled Pyodide wheels: `numpy` (**BSD-3-Clause**), `sqlite3` (**Public Domain / PSF-2.0**).
- **Code Editor (`public/monaco/`, `monaco-editor@0.58.0`, `@monaco-editor/react`)**:
  - Microsoft Corporation / Suren Atoyan — licensed under the **MIT License**.
- **UI Icons (`lucide-react@1.82.0`)**:
  - Lucide Contributors — licensed under the **ISC License** (derived from Feather Icons, MIT).
- **Brand & Educational Illustrations (`public/brand/salamander-*`)**:
  - First-party custom vector/raster educational illustrations authored specifically for the AI Forge V3 workspace under the repository's **MIT License**.

## 4. Core Runtime & Verification Libraries

AI Forge V3 relies on open-source packages declared in `package.json` (`next`, `react`, `dexie`, `zod`, `pyodide`, `monaco-editor`, `@monaco-editor/react`, `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex`, `lucide-react`, `tailwindcss`) and standard Python scientific packages (`numpy`, `pandas`, `scipy`, `scikit-learn`, `matplotlib`, `torch`, `torchvision`, `faiss-cpu`, `fastapi`, `pydantic`, `httpx`).
