/**
 * Deterministic accented-Vietnamese label restoration for the 42 core curriculum
 * Mermaid flowcharts whose JSON `diagramMermaidOrSvgNote` strings were authored
 * in ASCII-folded Vietnamese.
 *
 * Safety invariants:
 * 1. Exact multi-word label matching prevents any mutation of Python identifiers
 *    (`in_deg`, `pad_keep`, `swapaxes(-2, -1)`, `loss_i2t`, `free_pixels`, etc.),
 *    math notation, or any of the English reference diagrams under `/resources`.
 * 2. Native UTF-8 Vietnamese strings passed directly into `parseMermaidFlowchart`
 *    are preserved verbatim.
 * 3. Short single-word branch labels (`"Co"` / `"Khong"`) are restored only when
 *    the surrounding flowchart already contains Vietnamese labels.
 */

const EXACT_VIETNAMESE_DIAGRAM_LABELS: ReadonlyMap<string, string> = new Map([
  // Phase 09 — Attention, ViT, CLIP, VLM, LoRA & Inference Optimization
  [
    'Ket hop valid = causal_keep(j<=i) & pad_keep(col j != PAD)',
    'Kết hợp valid = causal_keep(j<=i) & pad_keep(col j != PAD)',
  ],
  [
    "Gan float('-inf') hoac finfo(dtype).min vao ~valid TRUOC Softmax",
    "Gán float('-inf') hoặc finfo(dtype).min vào ~valid TRƯỚC Softmax",
  ],
  [
    'Softmax(dim=-1): o bi che -> exp(-inf) = 0, tong hang = 1.0',
    'Softmax(dim=-1): ô bị che -> exp(-inf) = 0, tổng hàng = 1.0',
  ],
  [
    'Nhan V -> Output khong ro ri tuong lai & khong nhiem [PAD]',
    'Nhân V -> Output không rò rỉ tương lai & không nhiễm [PAD]',
  ],
  [
    'Scaled Dot-Product Attention song song tren h heads',
    'Scaled Dot-Product Attention song song trên h heads',
  ],
  [
    'Cat [CLS] + Cong pos_embed -> z_0 (B, N+1, D)',
    'Cat [CLS] + Cộng pos_embed -> z_0 (B, N+1, D)',
  ],
  [
    "L khoi Pre-LN: z + MHA(LN(z)) -> z' + MLP(LN(z'))",
    "L khối Pre-LN: z + MHA(LN(z)) -> z' + MLP(LN(z'))",
  ],
  [
    'CE theo hang: loss_i2t (B-1 negatives/anh)',
    'CE theo hàng: loss_i2t (B-1 negatives/ảnh)',
  ],
  [
    'CE theo cot S^T: loss_t2i (B-1 negatives/cau)',
    'CE theo cột S^T: loss_t2i (B-1 negatives/câu)',
  ],
  [
    'Frozen W_0 (FP16 hoac NF4 4-bit, requires_grad=False)',
    'Frozen W_0 (FP16 hoặc NF4 4-bit, requires_grad=False)',
  ],
  [
    'Trainable B (d_out, r) = 0 -> nhan (alpha / r)',
    'Trainable B (d_out, r) = 0 -> nhân (alpha / r)',
  ],
  [
    'h = W_0 x + (alpha/r) B(Ax) | Suy luan: W_merged = W_0 + (alpha/r)BA',
    'h = W_0 x + (alpha/r) B(Ax) | Suy luận: W_merged = W_0 + (alpha/r)BA',
  ],
  [
    '3 Tru cot Toi uu Suy luan tren RTX 4060 8GB',
    '3 Trụ cột Tối ưu Suy luận trên RTX 4060 8GB',
  ],
  [
    'Per-Channel INT8: W_q in [-127, 127] (giam 4x bang thong vs FP32)',
    'Per-Channel INT8: W_q in [-127, 127] (giảm 4x băng thông vs FP32)',
  ],
  [
    'Distillation (nhiet do tau): tau^2 * KL(softmax(z_t/tau) || softmax(z_s/tau))',
    'Distillation (nhiệt độ tau): tau^2 * KL(softmax(z_t/tau) || softmax(z_s/tau))',
  ],

  // Phase 10 — Detection, Segmentation, SAM & TensorRT/TAO
  ['Quy doi ve xyxy', 'Quy đổi về xyxy'],
  ['Sort giam dan theo confidence score', 'Sort giảm dần theo confidence score'],
  ['Danh gia: AP@0.5 vs COCO mAP@0.5:0.95', 'Đánh giá: AP@0.5 vs COCO mAP@0.5:0.95'],
  [
    'Panoptic Fusion: Sort Things theo score giam dan',
    'Panoptic Fusion: Sort Things theo score giảm dần',
  ],
  [
    'Ghi de free_pixels neu free_ratio >= thresh',
    'Ghi đè free_pixels nếu free_ratio >= thresh',
  ],
  [
    'Panoptic Map (class_id, instance_id) khong chong lan',
    'Panoptic Map (class_id, instance_id) không chồng lấn',
  ],
  [
    'PQ = SQ (do khit trung binh TP) x RQ (F1 tai IoU > 0.5)',
    'PQ = SQ (độ khít trung bình TP) x RQ (F1 tại IoU > 0.5)',
  ],
  ['Dung (ca 2 cung rong)', 'Đúng (cả 2 cùng rỗng)'],
  ['Tra ve (IoU=1.0, Dice=1.0)', 'Trả về (IoU=1.0, Dice=1.0)'],
  ['Sai (co it nhat 1 pixel duong)', 'Sai (có ít nhất 1 pixel dương)'],
  [
    'IoU = I / U, Dice = 2I / (|A| + |B|); neu 1 ben rong -> (0.0, 0.0)',
    'IoU = I / U, Dice = 2I / (|A| + |B|); nếu 1 bên rỗng -> (0.0, 0.0)',
  ],
  [
    'Tach vien 1px: m & (~interior) -> Boundary IoU nhay voi loi nhoe bien',
    'Tách viền 1px: m & (~interior) -> Boundary IoU nhạy với lỗi nhòe biên',
  ],
  ['Cross-Attn voi anh', 'Cross-Attn với ảnh'],
  [
    'Anh goc (H, W) -> ResizeLongestSide(1024) + Pad',
    'Ảnh gốc (H, W) -> ResizeLongestSide(1024) + Pad',
  ],
  [
    'ViT Image Encoder (chay 1 lan -> Cache 256x64x64)',
    'ViT Image Encoder (chạy 1 lần -> Cache 256x64x64)',
  ],
  [
    '2. Structured Channel Prune (cat kenh du thua)',
    '2. Structured Channel Prune (cắt kênh dư thừa)',
  ],
  [
    '3. Mandatory Retrain (phuc hoi mAP / mIoU)',
    '3. Mandatory Retrain (phục hồi mAP / mIoU)',
  ],
  [
    '4. Export ONNX -> trtexec trên GPU dich (sm_89)',
    '4. Export ONNX -> trtexec trên GPU đích (sm_89)',
  ],

  // Phase 11 — Scientific Research Methodology, Ablation & Statistical Rigor
  [
    'Pass 1 (5-10m): Title, Abstract, Headings, Conclusion -> Tra loi 5C',
    'Pass 1 (5-10m): Title, Abstract, Headings, Conclusion -> Trả lời 5C',
  ],
  ['Lien quan & dang tin?', 'Liên quan & đáng tin?'],
  [
    'Luu ghi chu 5C, dung lai tiet kiem thoi gian',
    'Lưu ghi chú 5C, dừng lại tiết kiệm thời gian',
  ],
  [
    'Pass 2 (45-60m): Soi Sơ do, Footnote Bang so, Baseline & Ablation',
    'Pass 2 (45-60m): Soi Sơ đồ, Footnote Bảng số, Baseline & Ablation',
  ],
  [
    'Pass 3 (Bai tru cot): Virtual Re-implementation & Tim lo hong gia dinh',
    'Pass 3 (Bài trụ cột): Virtual Re-implementation & Tìm lỗ hổng giả định',
  ],
  [
    'Literature Review: Ma tran Khoang trong (2-3 truc ky thuat)',
    'Literature Review: Ma trận Khoảng trống (2-3 trục kỹ thuật)',
  ],
  [
    'Xac dinh Diem nghen / Mau thuan co che chua giai quyet',
    'Xác định Điểm nghẽn / Mâu thuẫn cơ chế chưa giải quyết',
  ],
  [
    'Gia thuyet Khoa hoc: Co che + Bien doc lap + Bien kiem soat',
    'Giả thuyết Khoa học: Cơ chế + Biến độc lập + Biến kiểm soát',
  ],
  [
    'Tieu chi Bac bo dinh luong (3+ seeds, 95% CI)',
    'Tiêu chí Bác bỏ định lượng (3+ seeds, 95% CI)',
  ],
  [
    'Ung ho gia thuyet (kem phan tich gioi han)',
    'Ủng hộ giả thuyết (kèm phân tích giới hạn)',
  ],
  ['CI chua 0 hoac Delta <= 0', 'CI chứa 0 hoặc Delta <= 0'],
  [
    'Bac bo trung thuc & Phan tich nguyen nhan that bai',
    'Bác bỏ trung thực & Phân tích nguyên nhân thất bại',
  ],
  [
    'Tune cong bang ca Baseline & Proposed CHI tren tap Val',
    'Tune công bằng cả Baseline & Proposed CHỈ trên tập Val',
  ],
  [
    'Kiem tra One-Factor-at-a-Time (chi khac dung 1 nhan to gia thuyet)',
    'Kiểm tra One-Factor-at-a-Time (chỉ khác đúng 1 nhân tố giả thuyết)',
  ],
  [
    'Chot checkpoint dat Val cao nhat -> Danh gia Test DUNG 1 LAN cuoi',
    'Chốt checkpoint đạt Val cao nhất -> Đánh giá Test ĐÚNG 1 LẦN cuối',
  ],
  [
    'Khoa random + numpy + torch CPU/CUDA + cudnn.deterministic',
    'Khóa random + numpy + torch CPU/CUDA + cudnn.deterministic',
  ],
  [
    'Chay Ma tran Ablation: M_0, +A, +B, Full(A+B) cung seed',
    'Chạy Ma trận Ablation: M_0, +A, +B, Full(A+B) cùng seed',
  ],
  [
    'Tinh Dong gop bien & Chi phi Latency -> Giu module huu ich, cat bo phan du thua',
    'Tính Đóng góp biên & Chi phí Latency -> Giữ module hữu ích, cắt bỏ phần dư thừa',
  ],
  [
    'Tap Test N mau: cung danh gia boi M_0 va M_1',
    'Tập Test N mẫu: cùng đánh giá bởi M_0 và M_1',
  ],
  [
    'Paired Resample B=2000 lan: rut CUNG vector chi so idx size N',
    'Paired Resample B=2000 lần: rút CÙNG vector chỉ số idx size N',
  ],
  [
    'Tinh Delta_b tren idx (diffs[idx].mean() hoac metric_fn tren tap con)',
    'Tính Delta_b trên idx (diffs[idx].mean() hoặc metric_fn trên tập con)',
  ],
  [
    'Lay phan vi [2.5%, 97.5%] -> Kiem tra 0 co nam ngoai 95% CI khong',
    'Lấy phân vị [2.5%, 97.5%] -> Kiểm tra 0 có nằm ngoài 95% CI không',
  ],
  [
    'Slice Auditing: tach nhom aligned_bg vs counter_bg / thieu so',
    'Slice Auditing: tách nhóm aligned_bg vs counter_bg / thiểu số',
  ],
  [
    'Do Worst-Group Accuracy & Bias Gap (Geirhos 2020 / Ribeiro 2016)',
    'Đo Worst-Group Accuracy & Bias Gap (Geirhos 2020 / Ribeiro 2016)',
  ],
  [
    'Bao cao IMRaD trung thuc: Results (+/- std, 95% CI) + Limitations & Ethics',
    'Báo cáo IMRaD trung thực: Results (+/- std, 95% CI) + Limitations & Ethics',
  ],

  // Track A — Data Structures & Algorithms (DSA 01..10)
  ['Bai toan N >= 10^4 phan tu', 'Bài toán N >= 10^4 phần tử'],
  [
    'Bay O(N^2): x in list, list.pop(0), cong chuoi lap',
    'Bẫy O(N^2): x in list, list.pop(0), cộng chuỗi lặp',
  ],
  [
    "Chuan O(N): x in set/dict, deque.popleft(), ''.join(parts)",
    "Chuẩn O(N): x in set/dict, deque.popleft(), ''.join(parts)",
  ],
  ['~10^8+ phep toan', '~10^8+ phép toán'],
  ['Qua gio (TLE > 1s)', 'Quá giờ (TLE > 1s)'],
  ['~10^4 phep toan', '~10^4 phép toán'],
  ['Hoan thanh trong vai mili-giay', 'Hoàn thành trong vài mili-giây'],
  [
    'Bai toan Doan con / Cap chi so tren Mang & Chuoi',
    'Bài toán Đoạn con / Cặp chỉ số trên Mảng & Chuỗi',
  ],
  [
    'Two Pointers: Doi xung (l=0, r=N-1) hoac Doc-Ghi tai cho -> O(N) time, O(1) space',
    'Two Pointers: Đối xứng (l=0, r=N-1) hoặc Đọc-Ghi tại chỗ -> O(N) time, O(1) space',
  ],
  [
    'Fixed Window k: win += nums[i] - nums[i - k] (khoi tao best = sum(nums[:k]))',
    'Fixed Window k: win += nums[i] - nums[i - k] (khởi tạo best = sum(nums[:k]))',
  ],
  [
    'Variable Window [left..right]: left chi tang don dieu <= N buoc -> Tong 2N = O(N)',
    'Variable Window [left..right]: left chỉ tăng đơn điệu <= N bước -> Tổng 2N = O(N)',
  ],
  ['Khoi tao prefix = 0, counts = {0: 1}', 'Khởi tạo prefix = 0, counts = {0: 1}'],
  ['Duyet x: prefix += x', 'Duyệt x: prefix += x'],
  [
    '1. Tra cuu TRUOC: ans += counts.get(prefix - k, 0)',
    '1. Tra cứu TRƯỚC: ans += counts.get(prefix - k, 0)',
  ],
  [
    '2. Ghi nhan SAU: counts[prefix] = counts.get(prefix, 0) + 1',
    '2. Ghi nhận SAU: counts[prefix] = counts.get(prefix, 0) + 1',
  ],
  [
    'Monotonic Stack: luu chi so giam dan -> push 1 lan, pop <= 1 lan = O(N)',
    'Monotonic Stack: lưu chỉ số giảm dần -> push 1 lần, pop <= 1 lần = O(N)',
  ],
  [
    'Floyd Cycle: while fast and fast.next -> khoang cach trong chu trinh giam 1 moi buoc',
    'Floyd Cycle: while fast and fast.next -> khoảng cách trong chu trình giảm 1 mỗi bước',
  ],
  [
    'Binary Search: Chon DUNG 1 trong 2 quy uoc bat bien',
    'Binary Search: Chọn ĐÚNG 1 trong 2 quy ước bất biến',
  ],
  [
    'Doan dong [lo, hi]: hi = n-1, while lo <= hi, co bien lo = mid+1 / hi = mid-1',
    'Đoạn đóng [lo, hi]: hi = n-1, while lo <= hi, co biên lo = mid+1 / hi = mid-1',
  ],
  [
    'Nua mo [lo, hi): hi = n, while lo < hi, neu cond(mid) -> hi = mid, nguoc lai lo = mid+1',
    'Nửa mở [lo, hi): hi = n, while lo < hi, nếu cond(mid) -> hi = mid, ngược lại lo = mid+1',
  ],
  [
    'Ap dung cho bisect_left / std::lower_bound & Binary Search on Answer',
    'Áp dụng cho bisect_left / std::lower_bound & Binary Search on Answer',
  ],
  ['Dong N = 10^5 ung vien', 'Dòng N = 10^5 ứng viên'],
  ['Du K phan tu', 'Đủ K phần tử'],
  ['Bo qua trong O(1)', 'Bỏ qua trong O(1)'],
  ['Re trai: cap nhat high = root.val', 'Rẽ trái: cập nhật high = root.val'],
  [
    'Left Subtree: moi nut phai thoa low < val < root.val',
    'Left Subtree: mọi nút phải thỏa low < val < root.val',
  ],
  ['Re phai: cap nhat low = root.val', 'Rẽ phải: cập nhật low = root.val'],
  [
    'Right Subtree: moi nut phai thoa root.val < val < high',
    'Right Subtree: mọi nút phải thỏa root.val < val < high',
  ],
  [
    'Inorder (Left -> Root -> Right) voi Stack: duyet BST tang dan O(H + k)',
    'Inorder (Left -> Root -> Right) với Stack: duyệt BST tăng dần O(H + k)',
  ],
  ['Do thi G=(V, E) / Luoi R x C', 'Đồ thị G=(V, E) / Lưới R x C'],
  [
    'BFS (deque.popleft): Duong ngan nhat khong trong so O(V + E)',
    'BFS (deque.popleft): Đường ngắn nhất không trọng số O(V + E)',
  ],
  [
    'Iterative DFS (stack.pop): Dem thanh phan lien thong an toan voi V = 10^4+',
    'Iterative DFS (stack.pop): Đếm thành phần liên thông an toàn với V = 10^4+',
  ],
  [
    'Quy tac vang: visited.add(v) NGAY LUC append(v), khong cho toi pop!',
    'Quy tắc vàng: visited.add(v) NGAY LÚC append(v), không chờ tới pop!',
  ],
  ['Do thi co huong', 'Đồ thị có hướng'],
  [
    'Kahn Topo Sort: pre -> course, in_deg==0 vao deque; Cycle <=> len(order) < V',
    'Kahn Topo Sort: pre -> course, in_deg==0 vào deque; Cycle <=> len(order) < V',
  ],
  ['Do thi trong so khong am (w >= 0)', 'Đồ thị trọng số không âm (w >= 0)'],
  [
    'Dijkstra Min-Heap (d, u): bat buoc if d > dist[u]: continue -> O((V+E) log V)',
    'Dijkstra Min-Heap (d, u): bắt buộc if d > dist[u]: continue -> O((V+E) log V)',
  ],
  ['Co canh am (w < 0)', 'Có cạnh âm (w < 0)'],
  [
    'Khong dung Dijkstra (chot som sai!) -> Dung Bellman-Ford',
    'Không dùng Dijkstra (chốt sớm sai!) -> Dùng Bellman-Ford',
  ],
  [
    'Bai toan con goi dau + Cau truc con toi uu',
    'Bài toán con gối đầu + Cấu trúc con tối ưu',
  ],
  [
    'Top-Down: @lru_cache(None) tren tham so hashable (can than N > 1000)',
    'Top-Down: @lru_cache(None) trên tham số hashable (cẩn thận N > 1000)',
  ],
  [
    'Bottom-Up 2D (LCS): dp = [[0]*(n+1) for _ in range(m+1)] (CAM nhan list * gay aliasing!)',
    'Bottom-Up 2D (LCS): dp = [[0]*(n+1) for _ in range(m+1)] (CẤM nhân list * gây aliasing!)',
  ],

  // Track B — Technical English for AI (ENG 01..12)
  ['Phan loai ExceptionType', 'Phân loại ExceptionType'],
  [
    'Sai KIEU doi tuong (callable, operand, subscriptable)',
    'Sai KIỂU đối tượng (callable, operand, subscriptable)',
  ],
  [
    'Dung kieu nhung GIA TRI noi dung sai dinh dang (invalid literal)',
    'Đúng kiểu nhưng GIÁ TRỊ nội dung sai định dạng (invalid literal)',
  ],
  [
    'Chua khai bao ten bien hoac vuot bien chi so mang',
    'Chưa khai báo tên biến hoặc vượt biên chỉ số mảng',
  ],
  [
    'Buoc 1: Doc dong cuoi cung (ExceptionType + Message)',
    'Bước 1: Đọc dòng cuối cùng (ExceptionType + Message)',
  ],
  [
    'Buoc 2: Nguoc len bo qua site-packages & /lib/ (Windows \\Lib\\ + Linux /lib/python)',
    'Bước 2: Ngược lên bỏ qua site-packages & /lib/ (Windows \\Lib\\ + Linux /lib/python)',
  ],
  [
    'Buoc 3: Dung tai Frame du an gan day nhat (va uu tien khoi tren neu Chained Exception)',
    'Bước 3: Dừng tại Frame dự án gần đây nhất (và ưu tiên khối trên nếu Chained Exception)',
  ],
  [
    '2. Check SemVer: MAJOR bump hoac 0.x -> 0.y co BREAKING CHANGE?',
    '2. Check SemVer: MAJOR bump hoặc 0.x -> 0.y có BREAKING CHANGE?',
  ],
  [
    '3. Check OS/CUDA: Native Windows .venv hay bat buoc WSL2 + Docker?',
    '3. Check OS/CUDA: Native Windows .venv hay bắt buộc WSL2 + Docker?',
  ],
  [
    "Pandas 3.0+ Copy-on-Write: df[cond]['col']=v -> ChainedAssignmentError! Dung df.loc[cond, 'col']=v",
    "Pandas 3.0+ Copy-on-Write: df[cond]['col']=v -> ChainedAssignmentError! Dùng df.loc[cond, 'col']=v",
  ],
  ['Menh de Toan AI tieng Anh', 'Mệnh đề Toán AI tiếng Anh'],
  [
    'Quan sat Train Loss & Val Loss theo Epoch',
    'Quan sát Train Loss & Val Loss theo Epoch',
  ],
  [
    "Tang vot / NaN -> 'diverges' (overshoot, giam lr / clip grad)",
    "Tăng vọt / NaN -> 'diverges' (overshoot, giảm lr / clip grad)",
  ],
  [
    "Di ngang som o muc cao -> 'plateaus' (vanishing grad / lr qua nho)",
    "Đi ngang sớm ở mức cao -> 'plateaus' (vanishing grad / lr quá nhỏ)",
  ],
  [
    "Train giam sau nhung Val tang nguoc -> 'overfitting' (generalization gap widens)",
    "Train giảm sâu nhưng Val tăng ngược -> 'overfitting' (generalization gap widens)",
  ],
  [
    "Ca hai giam on dinh -> 'converges smoothly'",
    "Cả hai giảm ổn định -> 'converges smoothly'",
  ],
  [
    'Split TRUOC: X_train vs Held-out Val/Test',
    'Split TRƯỚC: X_train vs Held-out Val/Test',
  ],
  [
    'Tren Training Fold: goi .fit_transform(X_train, y_train)',
    'Trên Training Fold: gọi .fit_transform(X_train, y_train)',
  ],
  [
    'Tren Val / Test Fold: CHI goi .transform(X_eval) -> Chong Optimistic Bias!',
    'Trên Val / Test Fold: CHỈ gọi .transform(X_eval) -> Chống Optimistic Bias!',
  ],
  [
    "'channels, but got' -> NHWC sang NCHW bang permute(0, 3, 1, 2)",
    "'channels, but got' -> NHWC sang NCHW bằng permute(0, 3, 1, 2)",
  ],
  [
    "'not compatible ... stride' -> Non-contiguous sau transpose, goi .contiguous().view()",
    "'not compatible ... stride' -> Non-contiguous sau transpose, gọi .contiguous().view()",
  ],
  [
    "'CUDA out of memory' -> Giam batch, AMP fp16, loss.item(), no_grad()",
    "'CUDA out of memory' -> Giảm batch, AMP fp16, loss.item(), no_grad()",
  ],
  [
    '2. scaler.unscale_(opt) TRUOC clip_grad_norm_',
    '2. scaler.unscale_(opt) TRƯỚC clip_grad_norm_',
  ],
  [
    '4. Quantified Result (Con so cu the + Metric: 0.89 F1 / 12 ms)',
    '4. Quantified Result (Con số cụ thể + Metric: 0.89 F1 / 12 ms)',
  ],
]);

const CONTEXTUAL_SHORT_BRANCH_LABELS: ReadonlyMap<string, string> = new Map([
  ['Co', 'Có'],
  ['Khong', 'Không'],
]);

const VIETNAMESE_DIACRITIC_RE = /[\u00C0-\u024F\u1E00-\u1EFF]/;

function restoreMultiLineLabel(raw: string, allowShortBranchLabels: boolean): string {
  const exactWhole = EXACT_VIETNAMESE_DIAGRAM_LABELS.get(raw);
  if (exactWhole !== undefined) return exactWhole;
  if (allowShortBranchLabels) {
    const shortWhole = CONTEXTUAL_SHORT_BRANCH_LABELS.get(raw);
    if (shortWhole !== undefined) return shortWhole;
  }
  if (!raw.includes('\n')) return raw;

  return raw
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      const exactLine = EXACT_VIETNAMESE_DIAGRAM_LABELS.get(trimmed);
      if (exactLine !== undefined) return exactLine;
      if (allowShortBranchLabels) {
        const shortLine = CONTEXTUAL_SHORT_BRANCH_LABELS.get(trimmed);
        if (shortLine !== undefined) return shortLine;
      }
      return line;
    })
    .join('\n');
}

export function restoreVietnameseFlowchartLabels(
  nodes: Iterable<{ label: string }>,
  edges: Iterable<{ label?: string }>,
  subgraphs: Iterable<{ title: string }>,
): void {
  const nodeList = Array.from(nodes);
  const edgeList = Array.from(edges);
  const subgraphList = Array.from(subgraphs);
  let hasVietnameseContext = false;

  const checkContext = (text: string | undefined) => {
    if (!text || hasVietnameseContext) return;
    if (VIETNAMESE_DIACRITIC_RE.test(text) || EXACT_VIETNAMESE_DIAGRAM_LABELS.has(text)) {
      hasVietnameseContext = true;
      return;
    }
    if (text.includes('\n')) {
      for (const line of text.split('\n')) {
        if (EXACT_VIETNAMESE_DIAGRAM_LABELS.has(line.trim())) {
          hasVietnameseContext = true;
          return;
        }
      }
    }
  };

  for (const node of nodeList) checkContext(node.label);
  for (const edge of edgeList) checkContext(edge.label);
  for (const sg of subgraphList) checkContext(sg.title);

  for (const node of nodeList) {
    node.label = restoreMultiLineLabel(node.label, hasVietnameseContext);
  }
  for (const edge of edgeList) {
    if (edge.label) {
      edge.label = restoreMultiLineLabel(edge.label, hasVietnameseContext);
    }
  }
  for (const sg of subgraphList) {
    sg.title = restoreMultiLineLabel(sg.title, hasVietnameseContext);
  }
}
