# AI FORGE V2 — DETAILED TECHNICAL & CURRICULUM REQUIREMENTS (REFERENCE FOR SWARM)

## 1. Old Platform & Upstream Source References
- Old Vietnamese Platform: `https://ai-engineering-from-scratch-plum.vercel.app/` and `/course`
- Upstream Repository: `https://github.com/rohitg00/ai-engineering-from-scratch` (pinned commit `f5c9b4ac005ef93cc2200b565387f658660859e9`, check historical `b127165ab025`), Official Course Site: `https://aiengineeringfromscratch.com/`

## 2. Exact Section 1.4 External Authoritative Sources List
Verify each URL, org, credibility, appropriate chapters, difficulty, est. time, license, linked lesson IDs, verification date (find official replacement if unavailable; NEVER fabricate URLs):
- **Programming**:
  - `https://docs.python.org/3/tutorial/`
  - `https://cs50.harvard.edu/python/`
  - `https://git-scm.com/book/en/v2`
  - `https://missing.csail.mit.edu/`
  - `https://exercism.org/tracks/python`
- **Data Science**:
  - `https://numpy.org/learn/`
  - `https://pandas.pydata.org/docs/`
  - `https://www.kaggle.com/learn`
- **Mathematics**:
  - `https://mml-book.github.io/`
  - `https://www.3blue1brown.com/`
  - `https://ocw.mit.edu/`
- **Machine Learning**:
  - `https://developers.google.com/machine-learning/crash-course`
  - `https://scikit-learn.org/stable/user_guide.html`
  - `https://cs229.stanford.edu/`
- **Deep Learning & Computer Vision**:
  - `https://d2l.ai/`
  - `https://pytorch.org/tutorials/`
  - `https://cs231n.stanford.edu/`
  - `https://course.fast.ai/`
  - `https://docs.pytorch.org/vision/`
- **Visual Search**:
  - `https://github.com/facebookresearch/faiss`
  - `https://milvus.io/docs`
  - `https://github.com/openai/CLIP`
  - `https://github.com/mlfoundations/open_clip`
  - `https://www.sbert.net/`
- **Transformers & VLM**:
  - `https://huggingface.co/learn`
  - `https://huggingface.co/docs/transformers/`
  - `https://jalammar.github.io/illustrated-transformer/`
  - `https://arxiv.org/abs/1706.03762`
  - `https://huggingface.co/docs/peft/`
- **Segmentation & NVIDIA**:
  - `https://github.com/facebookresearch/segment-anything`
  - `https://developer.nvidia.com/tao-toolkit`
  - `https://developer.nvidia.com/`
- **Algorithms**:
  - `https://visualgo.net/en`
  - `https://opendatastructures.org/`

## 3. Exact Section 1.6 Core Curriculum Structure
- **Phase 0**: Diagnostic Assessment (programming logic, Python syntax recall vs C++, code writing, debugging, Git familiarity, math, technical English; outputs `SKIP | QUICK_REVIEW | FULL_STUDY | EXTRA_PRACTICE`).
- **Phase 1 — Python Recovery**: Variables, Data types, Input/output, Operators, Conditions, Loops, Strings, Lists, Tuples, Dictionaries, Sets, Functions, Scope, Comprehensions, File handling, Exceptions, Modules, Basic OOP, Debugging, Basic testing (+ complete CLI checkpoint).
- **Phase 2 — Engineering & Data Foundations**: Terminal, Git & GitHub, Virtual environments, Dependency management, NumPy, Pandas, Matplotlib, Data cleaning, SQL basics, API basics (+ mini-project).
- **Phase 3 — Mathematics for AI**: Vectors, Matrices, Dot products, Matrix multiplication, Norms, Probability, Statistics, Derivatives, Partial derivatives, Gradients, Optimization, Loss functions (connected to algorithms & Python code).
- **Phase 4 — Classical Machine Learning**: Regression, Classification, Clustering, Train/validation/test splits, Feature engineering, Cross-validation, Overfitting, Underfitting, Regularization, Data leakage, Evaluation metrics, scikit-learn pipelines (+ mini-project).
- **Phase 5 — Deep Learning**: Tensors, Neural networks, Activations, Forward propagation, Backpropagation, Gradient descent, Optimizers, PyTorch, Dataset & DataLoader, Training loops, Model checkpoints, Reproducibility (+ mini-project).
- **Phase 6 — Computer Vision**: Image representation, Pixels, RGB channels, Image preprocessing, Augmentation, Convolution, Padding, Stride, Pooling, CNN, Transfer learning, Image classification, Evaluation, Error analysis -> **Portfolio Project 1: Image Classifier**.
- **Phase 7 — Embeddings & Visual Retrieval**: Vector representations, Cosine similarity, Euclidean distance, Feature extraction, Nearest neighbors, Approximate nearest-neighbor search, Vector indexing, FAISS, Milvus, CLIP, OpenCLIP, Retrieval evaluation, Recall@K, mAP, Latency, Memory usage -> **Portfolio Project 2: Visual Search Engine**.
- **Phase 8 — RAG & AI Engineering**: Text embeddings, Tokenization, Chunking, Document ingestion, Retrieval, Reranking, Generation, Citations, Hallucination, Retrieval evaluation, Answer faithfulness, API engineering, FastAPI, Testing, Docker, Logging, Deployment fundamentals, Security fundamentals -> **Portfolio Project 3: RAG System**.
- **Phase 9 — Transformers & Multimodal AI**: Attention, Query/Key/Value, Self-attention, Multi-head attention, Positional encoding, Transformers, Vision Transformers, Contrastive learning, CLIP internals, Vision-Language Models, Multimodal fusion, Fine-tuning, LoRA, Model efficiency.
- **Phase 10 — Advanced Computer Vision**: Object detection, Bounding boxes, Semantic segmentation, Instance segmentation, Panoptic segmentation, IoU, Dice coefficient, Segmentation models, Segment Anything, NVIDIA TAO Toolkit, Efficient inference.
- **Phase 11 — AI Research**: Reading scientific papers, Research questions, Hypotheses, Literature reviews, Baselines, Experimental design, Reproducibility, Ablation studies, Statistical uncertainty, Error analysis, Dataset bias, Limitations, Research ethics, Academic writing -> **Research Extension** (convert 1 portfolio project to university research project).
- **Parallel Track A — DSA**: Big O, Arrays, Strings, Hash maps, Stack, Queue, Linked lists, Sorting, Searching, Recursion, Trees, Graphs, BFS, DFS, Basic DP.
- **Parallel Track B — Technical English**: Weekly technical readings, Vocabulary, Reading comprehension, Technical documentation, Error messages, GitHub README reading, Paper reading, Interview communication.

## 4. Exact Application & Content Schemas (Sections 2.3–2.14, 3.4, 4.8)
- **Required 24 Entities (2.3)**: Course, Track, Phase, Module, Skill, Lesson, Prerequisite, Exercise, TestCase, Assessment, Project, ProjectMilestone, Resource, GlossaryEntry, VocabularyEntry, UserProfile, LessonProgress, CodingAttempt, AssessmentResult, SkillEvidence, StudySession, ReviewSchedule, CareerRequirement, CurriculumVersion.
- **Required 14 Routes (2.4)**: `/dashboard`, `/onboarding`, `/roadmap`, `/learn`, `/practice`, `/playground`, `/labs`, `/projects`, `/assessments`, `/resources`, `/english`, `/career`, `/notes`, `/settings`.
- **Mastery States (2.10)**: `NOT_STARTED`, `LEARNING`, `PRACTICED`, `ASSESSMENT_PASSED`, `MASTERED`, `REVIEW_NEEDED`.
- **Hint Ladder (2.11)**: L1 clarify problem, L2 recall concept, L3 suggest approach, L4 pseudocode, L5 partial implementation, L6 reference solution after explicit user action.
- **27-Point Core Lesson Template (3.4)**: Title, Estimated total learning time, Skill IDs, Prerequisites, Measurable objectives, Why it matters, Career relevance, Quick recall of prior knowledge, Everyday analogy, Accurate technical definition, Detailed step-by-step explanation, Worked example, Runnable code example, Important code explanations, Expected output, Common misconceptions, Common errors, Debugging instructions, Guided practice, Independent practice, Progressive hints, Reference solution, Quiz/knowledge checks, Mastery gate, Vocabulary, Verified source references, Recommended review activity.
- **15 Interactive AI Labs (4.8)**: (1) Vectors & cosine similarity, (2) Matrix multiplication, (3) Linear regression, (4) Gradient descent, (5) Classification decision boundaries, (6) Overfitting, (7) Neural network forward propagation, (8) Image pixels & channels, (9) Convolution & kernels, (10) Pooling, (11) Confusion matrix & metrics, (12) Vector similarity search, (13) Attention mechanism, (14) RAG chunking & retrieval, (15) Segmentation IoU & Dice.
