export interface LabFollowUpQuestion {
  promptVi: string;
  optionsVi: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface LabCatalogItem {
  id: string;
  number: number;
  phaseId: string;
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  objectiveVi: string;
  parameterGuideVi: string;
  guidedExperimentVi: string;
  followUpQuestion: LabFollowUpQuestion;
  disclosureVi: string;
  linkedLessonId: string;
}

export const LAB_HONEST_DISCLOSURE =
  'Mô phỏng toán học trong trình duyệt — không phải huấn luyện GPU thật';

export const LAB_CATALOG: LabCatalogItem[] = [
  {
    id: 'lab-01-vector-cosine',
    number: 1,
    phaseId: 'phase-03',
    titleVi: 'Lab 1: Vector, Tích vô hướng & Cosine Similarity',
    titleEn: 'Vector Addition, Dot Product & Cosine Similarity',
    summaryVi: 'Thử nghiệm hai vector 2D để thấy sự khác biệt giữa độ lớn Euclid và góc Cosine.',
    objectiveVi:
      'Phân biệt độ dài vector (Norm L2), tích vô hướng (Dot Product) và độ tương đồng theo góc (Cosine Similarity) trong tìm kiếm đặc trưng AI.',
    parameterGuideVi:
      'Tọa độ (Ax, Ay) và (Bx, By) đổi hướng và độ dài mũi tên; khi A và B cùng hướng nhưng khác độ dài, Cosine vẫn giữ nguyên +1.0 trong khi Dot Product thay đổi.',
    guidedExperimentVi:
      'Đặt A=(1, 1) và thử B=(2, 2) rồi B=(5, 5): quan sát Cosine giữ 1.0 nhưng ||B|| và A·B tăng mạnh. Sau đó thử B=(-1, 1) để quan sát vector trực giao (Cosine = 0).',
    followUpQuestion: {
      promptVi: 'Nếu nhân đôi độ dài vector B (giữ nguyên hướng, không đổi A), đại lượng nào KHÔNG đổi?',
      optionsVi: [
        'Tích vô hướng A · B tăng gấp đôi',
        'Cosine Similarity giữa A và B',
        'Chuẩn Euclid ||B|| tăng gấp bốn',
        'Vector tổng A + B giữ nguyên',
      ],
      correctIndex: 1,
      explanationVi: 'Cosine Similarity đã chia cho ||A|| · ||B|| nên hoàn toàn bất biến với độ dài (scale-invariant) của vector khác 0.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p03-01',
  },
  {
    id: 'lab-02-matrix-mult',
    number: 2,
    phaseId: 'phase-03',
    titleVi: 'Lab 2: Nhân ma trận & Kiểm tra Shape (M x K) * (K x N)',
    titleEn: 'Matrix Multiplication Shape & Output Explorer',
    summaryVi: 'Kiểm tra phép nhân ma trận hợp lệ, báo lỗi lệch shape và tính từng phần tử đầu ra.',
    objectiveVi:
      'Nắm quy tắc khớp chiều trong của phép nhân ma trận (M x K) @ (K x N) -> (M x N) để tự chẩn đoán lỗi RuntimeError mat1 and mat2 shapes cannot be multiplied.',
    parameterGuideVi:
      'Thanh trượt thay đổi số cột K_A của ma trận A (2 x K_A) trong khi ma trận B cố định (3 x 2); chỉ khi K_A == 3 phép nhân mới hợp lệ.',
    guidedExperimentVi:
      'Kéo số cột A về 2 hoặc 4 để quan sát thông báo lệch shape, sau đó kéo về 3 để thấy ma trận kết quả (2 x 2) hiện từng giá trị dot-product hàng-cột.',
    followUpQuestion: {
      promptVi: 'Batch kích thước (32, 128) đi qua lớp Linear trọng số W shape (128, 64) cho đầu ra shape gì?',
      optionsVi: [
        '(128, 128)',
        '(64, 32)',
        '(32, 64)',
        'Không nhân được vì 32 != 64',
      ],
      correctIndex: 2,
      explanationVi: 'Chiều trong cùng bằng 128 nên hợp lệ; chiều ngoài (32) x (64) tạo tensor đầu ra shape (32, 64).',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p03-02',
  },
  {
    id: 'lab-03-linear-regression',
    number: 3,
    phaseId: 'phase-04',
    titleVi: 'Lab 3: Hồi quy tuyến tính & Hàm mất mát MSE',
    titleEn: 'Linear Regression Fit & MSE Loss Explorer',
    summaryVi: 'Điều chỉnh hệ số góc w và bias b để quan sát phần dư và giá trị Mean Squared Error.',
    objectiveVi:
      'Hiểu trực quan ý nghĩa hình học của sai số phần dư (y_pred - y_true) và cách bình phương phần dư phạt mạnh các điểm lệch lớn.',
    parameterGuideVi:
      'w điều chỉnh độ dốc đường thẳng dự đoán; b dịch chuyển đường thẳng theo trục tung. Đoạn thẳng đỏ trên đồ thị biểu diễn sai số tại từng điểm.',
    guidedExperimentVi:
      'Thử w=1.0, b=0.0 rồi điều chỉnh dần về w=2.0, b=1.0 trên tập y = 2x + 1 để thấy các đoạn sai số biến mất và MSE giảm về 0.',
    followUpQuestion: {
      promptVi: 'Vì sao MSE bình phương sai số (y_pred - y) thay vì chỉ cộng trực tiếp (y_pred - y)?',
      optionsVi: [
        'Để giữ đơn vị giống hệt y ban đầu',
        'Để làm giảm tác động của điểm ngoại lai (outlier)',
        'Để ép đường hồi quy luôn đi qua gốc tọa độ',
        'Để sai số dương và âm không triệt tiêu nhau và hàm trơn khả vi',
      ],
      correctIndex: 3,
      explanationVi: 'Bình phương giúp mọi sai số không âm (tránh âm/dương triệt tiêu), phạt mạnh lỗi lớn và tạo đạo hàm liên tục cho tối ưu hóa.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p04-02',
  },
  {
    id: 'lab-04-gradient-descent',
    number: 4,
    phaseId: 'phase-03',
    titleVi: 'Lab 4: Gradient Descent & Bẫy Learning Rate phân kỳ',
    titleEn: 'Gradient Descent Step Size & Divergence Visualizer',
    summaryVi: 'Chạy từng bước tối ưu f(x) = (x - 3)^2 với learning rate nhỏ, vừa và quá lớn.',
    objectiveVi:
      'Quan sát ảnh hưởng trực tiếp của hệ số học (learning rate η) lên tốc độ hội tụ, dao động qua lại và phân kỳ bùng nổ Loss.',
    parameterGuideVi:
      'η nhỏ (< 0.1) tiến chậm từng bước về x=3; η vừa (~0.2-0.5) hội tụ nhanh; với f(x)=(x-3)^2 có đạo hàm bậc hai bằng 2, khi η > 1.0 bước nhảy vượt quá đối xứng bên kia parabol làm Loss phân kỳ.',
    guidedExperimentVi:
      'Đặt η=0.05 (chậm), chuyển sang η=0.35 (hội tụ nhanh), rồi kéo lên η=1.10 để nhìn rõ đường đi zíc-zắc đỏ vọt ra xa cực tiểu.',
    followUpQuestion: {
      promptVi: 'Trong huấn luyện mạng nơ-ron, nếu Loss tăng vọt thành NaN ngay những bước đầu, nguyên nhân thường gặp nhất là gì?',
      optionsVi: [
        'Learning rate quá lớn khiến bước cập nhật vượt lố và phân kỳ',
        'Learning rate quá nhỏ bằng 1e-5',
        'Dữ liệu Validation có nhiều ảnh hơn dữ liệu Test',
        'Không dùng BatchNorm ở lớp đầu ra cuối cùng',
      ],
      correctIndex: 0,
      explanationVi: 'Learning rate vượt ngưỡng ổn định làm bước cập nhật đi sang phía có độ dốc lớn hơn, gây bùng nổ gradient và NaN.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p03-08',
  },
  {
    id: 'lab-05-decision-boundary',
    number: 5,
    phaseId: 'phase-04',
    titleVi: 'Lab 5: Biên quyết định Tuyến tính & Xác suất Sigmoid',
    titleEn: 'Linear Decision Boundary & Logistic Sigmoid',
    summaryVi: 'Thay đổi trọng số (w1, w2, b) để phân tách hai cụm điểm 2D và đo Accuracy.',
    objectiveVi:
      'Hiểu đường thẳng w1*x1 + w2*x2 + b = 0 là mặt ranh giới có xác suất Sigmoid P(y=1) = 0.5 chia đôi không gian đặc trưng 2D.',
    parameterGuideVi:
      'w1 xoay độ nghiêng mặt phân tách theo trục x1; bias b dịch chuyển vị trí đường ranh giới qua trái/phải mà không đổi hướng pháp tuyến.',
    guidedExperimentVi:
      'Thử w1=1.0, bias=-1.0 (tách sai cụm điểm) rồi điều chỉnh bias về -4.5 để đường thẳng nằm gọn giữa cụm xanh (y=0) và cụm cam (y=1), đạt 100% Accuracy.',
    followUpQuestion: {
      promptVi: 'Tại đúng các điểm nằm trên đường biên w1*x1 + w2*x2 + b = 0, xác suất Sigmoid bằng bao nhiêu?',
      optionsVi: [
        '0.0',
        '0.5',
        '1.0',
        'Không xác định vì chia cho 0',
      ],
      correctIndex: 1,
      explanationVi: 'sigmoid(0) = 1 / (1 + e^0) = 1 / 2 = 0.5 — ranh giới cân bằng giữa hai lớp.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p04-03',
  },
  {
    id: 'lab-06-poly-overfitting',
    number: 6,
    phaseId: 'phase-04',
    titleVi: 'Lab 6: Bias-Variance, Overfitting & Ridge Regularization',
    titleEn: 'Real Polynomial Least-Squares & Ridge Overfitting Lab',
    summaryVi: 'Giải phương trình chuẩn Ridge thực sự trên dữ liệu nhiễu để so sánh Train vs Val MSE từ bậc 1 đến 8.',
    objectiveVi:
      'Phân biệt Underfitting (bậc thấp), cân bằng tổng quát (bậc 2-3), Overfitting dao động mạnh (bậc cao) và vai trò điều chuẩn L2 (λ).',
    parameterGuideVi:
      'Degree (1..8) tăng bậc đa thức đặc trưng [1, x, x^2, ..., x^d]; Ridge λ cộng phạt λ||w||^2 vào ma trận X^T X để kìm biên độ hệ số bậc cao.',
    guidedExperimentVi:
      'Đặt λ=0 và kéo Degree từ 1 -> 2 -> 7 (hoặc 8) để thấy Train MSE giảm về 0 nhưng Val MSE vọt tăng > 0.5 (Overfitting). Sau đó tăng λ từ 0 lên 0.25 ở Degree 7 để quan sát đường cong dịu lại và Val MSE giảm mạnh.',
    followUpQuestion: {
      promptVi: 'Khi tăng bậc đa thức từ 2 lên 7 với λ=0, dấu hiệu nào khẳng định mô hình đang Overfitting?',
      optionsVi: [
        'Train MSE lẫn Validation MSE đều tăng mạnh song song',
        'Validation MSE giảm nhanh hơn Train MSE',
        'Train MSE rất thấp nhưng Validation MSE lại tăng vọt',
        'Đường hồi quy trở thành đường thẳng nằm ngang',
      ],
      correctIndex: 2,
      explanationVi: 'Mô hình bậc cao uốn lượn bám sát nhiễu trên tập Train (Train MSE thấp) nhưng dao động sai lệch lớn ở điểm Validation chưa thấy.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p04-06',
  },
  {
    id: 'lab-07-nn-forward',
    number: 7,
    phaseId: 'phase-05',
    titleVi: 'Lab 7: Forward Pass Mạng nơ-ron 2 tầng (ReLU + BCE)',
    titleEn: '2-Layer Neural Network Forward Pass Stepper',
    summaryVi: 'Theo dõi giá trị trung gian từng neuron lớp ẩn (ReLU), logit đầu ra và Binary Cross-Entropy.',
    objectiveVi:
      'Nhìn xuyên qua "hộp đen" một mạng 2 tầng: tích vô hướng, hàm kích hoạt phi tuyến ReLU (triệt tiêu giá trị âm), logit tuyến tính và xác suất BCE.',
    parameterGuideVi:
      'Kéo x1 từ -2 đến +3 để theo dõi thời điểm neuron ẩn h1 hoặc h2 bị "tắt" (= 0 bởi ReLU) hoặc kích hoạt dương và kéo theo xác suất P(y=1).',
    guidedExperimentVi:
      'Thử x1 = -1.5 để quan sát h1 = ReLU(z1) bị cắt về 0 nhưng h2 vẫn hoạt động, sau đó kéo x1 từ +1.5 lên +2.5 trong miền dương để xem h1 bật mạnh và làm BCE Loss giảm sâu (0.3133 → 0.1530).',
    followUpQuestion: {
      promptVi: 'Nếu bỏ hết các hàm kích hoạt phi tuyến (như ReLU) giữa hai lớp Linear liên tiếp, mạng 10 tầng tương đương mô hình gì?',
      optionsVi: [
        'Mạng hồi quy sâu hơn với độ chính xác tăng theo lũy thừa',
        'Mạng tích chập 2D không cần pooling',
        'Mạng có khả năng học hàm XOR không cần bias',
        'Chỉ tương đương một phép biến đổi tuyến tính duy nhất (1 lớp)',
      ],
      correctIndex: 3,
      explanationVi: 'Hợp của các ma trận tuyến tính W2(W1 x) vẫn chỉ là một ma trận tuyến tính W_eq x nên mất khả năng biểu diễn phi tuyến.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p05-03',
  },
  {
    id: 'lab-08-rgb-tensor',
    number: 8,
    phaseId: 'phase-06',
    titleVi: 'Lab 8: Ma trận Pixel RGB & Chuẩn hóa Tensor [0, 1]',
    titleEn: 'RGB Pixel Grid & ImageNet Normalization',
    summaryVi: 'Quan sát giá trị uint8 [0..255] chuyển sang float [0..1] và chuẩn hóa mean/std ImageNet.',
    objectiveVi:
      'Hiểu vì sao mô hình pretrained CNN/ViT trên ImageNet cho kết quả sai nếu bạn quên chia 255 hoặc quên trừ mean/chia std đúng kênh RGB.',
    parameterGuideVi:
      'Thanh trượt chỉnh 3 kênh Đỏ (R), Lục (G), Lam (B) từ 0 đến 255; ô màu hiển thị màu sắc thực và bảng tính tensor sau hai bước chuẩn hóa.',
    guidedExperimentVi:
      'Thử màu xám thuần (R=128, G=128, B=128) và màu đỏ rực (R=255, G=0, B=0) để xem giá trị sau chuẩn hóa ImageNet âm hay dương quanh 0.',
    followUpQuestion: {
      promptVi: 'Tại sao giá trị pixel sau khi chuẩn hóa ImageNet ((x/255 - mean)/std) có thể mang dấu âm?',
      optionsVi: [
        'Vì pixel tối hơn giá trị trung bình của tập ImageNet nên hiệu x_scaled - mean âm',
        'Vì ảnh bị lỗi định dạng BGR thay vì RGB',
        'Vì GPU RTX 4060 chỉ tính được số âm ở chế độ fp16',
        'Vì phép chia std làm đảo ngược dấu pixel',
      ],
      correctIndex: 0,
      explanationVi: 'Chuẩn hóa Z-score đưa dữ liệu về quanh trung bình 0 nên mọi cường độ sáng thấp hơn mean đều có giá trị âm.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p06-01',
  },
  {
    id: 'lab-09-conv2d',
    number: 9,
    phaseId: 'phase-06',
    titleVi: 'Lab 9: Tích chập 2D (Kernels, Padding & Stride)',
    titleEn: '2D Convolution Kernel, Padding & Stride Explorer',
    summaryVi: 'Trượt kernel 3x3 trên ảnh xám 5x5 có biên thẳng đứng với tùy chọn Padding (0/1) và Stride (1/2).',
    objectiveVi:
      'Nắm công thức kích thước đầu ra floor((H + 2*P - K) / S) + 1 và hiểu vì sao kernel phát hiện cạnh dọc cho phản ứng mạnh ngay ranh giới 10 -> 90.',
    parameterGuideVi:
      'Kernel (edge/blur/sharpen) đổi trọng số bộ lọc 3x3; Padding (0 hoặc 1) thêm viền số 0 quanh ảnh để giữ kích thước; Stride (1 hoặc 2) đổi bước nhảy cửa sổ trượt.',
    guidedExperimentVi:
      'Chọn Edge + Padding=0 + Stride=1 (ra 3x3), sau đó bật Padding=1 (ra 5x5 giữ nguyên kích thước ảnh gốc), cuối cùng thử Stride=2 để thấy kích thước giảm một nửa.',
    followUpQuestion: {
      promptVi: 'Ảnh đầu vào 32x32, kernel 3x3, padding=1, stride=1 cho feature map đầu ra kích thước bao nhiêu?',
      optionsVi: [
        '30 x 30',
        '32 x 32',
        '16 x 16',
        '34 x 34',
      ],
      correctIndex: 1,
      explanationVi: 'floor((32 + 2*1 - 3) / 1) + 1 = 31 + 1 = 32 — đây là "same padding" giúp giữ nguyên chiều không gian.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p06-03',
  },
  {
    id: 'lab-10-pooling',
    number: 10,
    phaseId: 'phase-06',
    titleVi: 'Lab 10: Max Pooling vs Average Pooling Downsampling',
    titleEn: 'Max vs Average Pooling Explorer',
    summaryVi: 'Giảm kích thước feature map 4x4 xuống 2x2 và so sánh giữ đặc trưng nổi bật vs làm mượt.',
    objectiveVi:
      'Hiểu cơ chế giảm chiều không gian không cần tham số học của Pooling 2x2 stride 2 và sự khác biệt khi giữ đỉnh kích hoạt (Max) với lấy trung bình vùng (Avg).',
    parameterGuideVi:
      'Chuyển đổi giữa MaxPool 2x2 (lấy giá trị cực đại mỗi góc 2x2) và AvgPool 2x2 (lấy trung bình cộng 4 ô trong vùng).',
    guidedExperimentVi:
      'So sánh góc trên-trái [1, 5; 3, 9]: MaxPool giữ nguyên tín hiệu mạnh 9, trong khi AvgPool làm loãng xuống 4.5.',
    followUpQuestion: {
      promptVi: 'Một tầng MaxPool2d(kernel_size=2, stride=2) có bao nhiêu tham số (weights/biases) cần học qua backpropagation?',
      optionsVi: [
        '4 tham số',
        '2 tham số',
        '0 tham số',
        '16 tham số',
      ],
      correctIndex: 2,
      explanationVi: 'Pooling chỉ lấy max hoặc mean cố định trên từng cửa sổ cục bộ, hoàn toàn không có trọng số học được.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p06-04',
  },
  {
    id: 'lab-11-confusion-matrix',
    number: 11,
    phaseId: 'phase-04',
    titleVi: 'Lab 11: Confusion Matrix & Đánh đổi Precision / Recall',
    titleEn: 'Classification Threshold & Precision/Recall/F1 Tradeoff',
    summaryVi: 'Kéo ngưỡng quyết định từ 0.1 đến 0.95 trên bài toán có lớp dương/âm để hiểu Precision vs Recall.',
    objectiveVi:
      'Hiểu ngưỡng xác suất mặc định 0.5 không phải lúc nào cũng tối ưu: nâng ngưỡng tăng Precision nhưng giảm Recall; hạ ngưỡng tăng Recall nhưng dễ tăng False Positive.',
    parameterGuideVi:
      'Thanh Threshold thay đổi ngưỡng phân loại pred = (prob >= threshold ? 1 : 0), cập nhật tức thì bảng TP/FP/TN/FN và 4 chỉ số.',
    guidedExperimentVi:
      'Kéo Threshold từ 0.30 lên 0.80 để thấy FP giảm về 0 (Precision = 1.0) nhưng FN tăng làm Recall tụt mạnh; tìm ngưỡng tối ưu F1 cao nhất.',
    followUpQuestion: {
      promptVi: 'Trong bài toán phát hiện lỗi sản phẩm dây chuyền (bỏ sót lỗi rất tốn kém), bạn ưu tiên tối ưu ngưỡng theo hướng nào?',
      optionsVi: [
        'Tăng ngưỡng thật cao lên 0.95 để giảm Recall',
        'Chỉ nhìn vào chỉ số Accuracy tổng thể',
        'Xóa bớt mẫu lớp lỗi khỏi tập Validation',
        'Hạ ngưỡng hợp lý để ưu tiên Recall cao, hạn chế False Negative',
      ],
      correctIndex: 3,
      explanationVi: 'Bỏ sót ca dương tính thật là False Negative (FN); ưu tiên Recall cao giúp bắt tối đa ca lỗi dù chấp nhận kiểm tra lại một ít FP.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p04-08',
  },
  {
    id: 'lab-12-vector-search',
    number: 12,
    phaseId: 'phase-07',
    titleVi: 'Lab 12: Tìm kiếm Vector Cosine & Xếp hạng Top-K',
    titleEn: 'Vector Similarity Search & Top-K Ranking',
    summaryVi: 'Mô phỏng truy vấn embedding ảnh/văn bản trong không gian 2D/3D để tìm Top-K hàng xóm gần nhất.',
    objectiveVi:
      'Hiểu nguyên lý lõi của Visual Search và FAISS/Milvus: mã hóa truy vấn thành vector, tính Cosine Similarity với kho embedding và sắp xếp Top-K.',
    parameterGuideVi:
      'Chỉnh tọa độ truy vấn (qx, qy) và số kết quả trả về Top-K để quan sát điểm số similarity và thứ hạng ứng viên thay đổi ngay trên đồ thị 2D.',
    guidedExperimentVi:
      'Dịch chuyển vector truy vấn từ gần "Mèo trắng" sang gần "Ô tô tải" và quan sát thứ hạng #1 đổi chỗ tương ứng.',
    followUpQuestion: {
      promptVi: 'Nếu các vector đã được chuẩn hóa độ dài L2 về 1 (unit norm), thứ hạng tìm kiếm bằng Cosine Similarity trùng với phép nào?',
      optionsVi: [
        'Tích vô hướng (Inner Product) lớn nhất và khoảng cách Euclid L2 nhỏ nhất',
        'Tổng các phần tử vector (L1 sum) lớn nhất',
        'Chỉ số phần tử đầu tiên lớn nhất',
        'Không liên quan gì đến khoảng cách Euclid',
      ],
      correctIndex: 0,
      explanationVi: 'Với ||a|| = ||b|| = 1, ||a - b||^2 = 2 - 2(a · b) và Cosine(a, b) = a · b nên xếp hạng hoàn toàn tương đương.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p07-02',
  },
  {
    id: 'lab-13-attention',
    number: 13,
    phaseId: 'phase-09',
    titleVi: 'Lab 13: Scaled Dot-Product Attention (Q, K, V)',
    titleEn: 'Scaled Dot-Product Attention Heatmap',
    summaryVi: 'Tính softmax(Q K^T / sqrt(d_k)) V với 2 query, 3 key/value và nhìn rõ ma trận trọng số attention.',
    objectiveVi:
      'Hiểu cách Query truy vấn độ khớp với các Key để tạo trọng số phân phối xác suất (tổng mỗi hàng = 1.0) trước khi trộn các vector Value.',
    parameterGuideVi:
      'Chỉnh Cường độ Query, số chiều khóa d_k (2 → 16) và bật/tắt nút "Chia cho √d_k" để quan sát sự bão hòa Softmax (1 ô chiếm gần 100% trọng số) khi thiếu chuẩn hóa √d_k.',
    guidedExperimentVi:
      'Chọn d_k = 16, Query Scale = 2.0 rồi tắt "Chia cho √d_k": bạn sẽ thấy trọng số Softmax cực đại vọt lên sát 1.00 (bão hòa làm triệt tiêu gradient). Bật lại "Chia cho √d_k" để thấy phân phối dịu trở lại!',
    followUpQuestion: {
      promptVi: 'Vì sao công thức Transformer phải chia tích Q K^T cho sqrt(d_k) trước khi đưa vào Softmax?',
      optionsVi: [
        'Để làm tăng kích thước ma trận đầu ra theo số chiều d_k',
        'Để ổn định phương sai của tích vô hướng, tránh Softmax bão hòa sinh gradient gần 0',
        'Để biến đổi Attention thành phép tích chập 2D',
        'Để loại bỏ hoàn toàn vai trò của ma trận Value V',
      ],
      correctIndex: 1,
      explanationVi: 'Khi d_k lớn, phương sai của Q·K tỷ lệ với d_k; chia sqrt(d_k) giữ phương sai ổn định quanh 1 giúp gradient không bị triệt tiêu qua Softmax.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p09-01',
  },
  {
    id: 'lab-14-rag-chunking',
    number: 14,
    phaseId: 'phase-08',
    titleVi: 'Lab 14: RAG Chunk Size, Overlap & Độ phủ trích dẫn',
    titleEn: 'RAG Chunking & Top-K Retrieval Tradeoff Simulator',
    summaryVi: 'Thử thay đổi kích thước đoạn (chunk size) và overlap để cân bằng giữ nguyên ngữ cảnh và giảm nhiễu.',
    objectiveVi:
      'Hiểu vì sao cắt chunk quá nhỏ dễ làm đứt gãy thông tin ở ranh giới câu, trong khi overlap hợp lý nối lại ngữ cảnh với chi phí tăng số lượng đoạn cần đánh chỉ mục.',
    parameterGuideVi:
      'Chunk size đặt số từ tối đa mỗi đoạn; Overlap đặt số từ gối đầu giữa hai đoạn liên tiếp (tự giới hạn nhỏ hơn Chunk size).',
    guidedExperimentVi:
      'Thử Chunk=6, Overlap=0 (có cụm "RTX 4060 8GB" có thể bị tách ranh giới) rồi tăng Overlap=2 để thấy đoạn kế tiếp bảo toàn ngữ cảnh gối đầu.',
    followUpQuestion: {
      promptVi: 'Hậu quả chính nếu đặt Chunk overlap quá lớn (ví dụ overlap = 80% chunk size) trong hệ thống RAG thực tế là gì?',
      optionsVi: [
        'Mô hình sinh văn bản tự động chạy nhanh hơn gấp đôi',
        'Giảm toàn bộ dung lượng lưu trữ Vector DB xuống 0',
        'Số chunk tăng vọt, dư thừa thông tin trùng lặp trong top-K và tốn bộ nhớ/chi phí index',
        'Hệ thống không thể tính được độ tương đồng Cosine',
      ],
      correctIndex: 2,
      explanationVi: 'Step bước nhảy = size - overlap thu hẹp làm số đoạn bùng nổ và Top-K dễ lấy toàn đoạn lặp lại cùng một đoạn văn gốc.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p08-02',
  },
  {
    id: 'lab-15-iou-dice',
    number: 15,
    phaseId: 'phase-10',
    titleVi: 'Lab 15: Thước đo Phân vùng Ảnh — IoU & Dice Score',
    titleEn: 'Segmentation Overlap IoU & Dice Calculator',
    summaryVi: 'Điều chỉnh vị trí (X, Y) và kích thước (W, H) hộp dự đoán trên lưới mask 6x6 để đo Intersection, Union, IoU và Dice.',
    objectiveVi:
      'Hiểu công thức trực diện của IoU = |A ∩ B| / |A ∪ B| và Dice = 2|A ∩ B| / (|A| + |B|), đồng thời kiểm chứng bất đẳng thức Dice = 2·IoU / (1 + IoU) >= IoU.',
    parameterGuideVi:
      'Chỉnh Pred X, Pred Y (góc trên-trái) và Pred W, Pred H (rộng, cao) của hộp dự đoán màu xanh trên nền Ground Truth cố định (X=1, Y=1, W=3, H=3).',
    guidedExperimentVi:
      'Bắt đầu từ khớp hoàn toàn (X=1, Y=1, W=3, H=3 -> IoU=1.0), dịch X sang 2 để xem IoU giảm xuống 0.50 nhưng Dice bằng 0.6667, rồi dịch sang X=4 để thấy IoU=Dice=0.',
    followUpQuestion: {
      promptVi: 'Với hai mặt nạ khác rỗng giao nhau một phần (0 < IoU < 1), mối quan hệ nào sau đây LUÔN ĐÚNG?',
      optionsVi: [
        'IoU luôn lớn hơn hẳn Dice',
        'IoU và Dice luôn bằng nhau chính xác ở mọi mức chồng lấn',
        'IoU luôn bằng 1 - Dice',
        'Dice = 2*IoU / (1 + IoU) nên Dice luôn lớn hơn IoU',
      ],
      correctIndex: 3,
      explanationVi: 'Vì 1 + IoU < 2 khi IoU < 1, phân số 2*IoU / (1 + IoU) luôn lớn hơn IoU.',
    },
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p10-03',
  },
];

// 1. Vector Addition, Dot Product & Cosine Similarity
export function computeVectorMetrics(a: number[], b: number[]) {
  if (a.length !== b.length || a.length === 0) {
    throw new Error('Hai vector phải có cùng số chiều > 0.');
  }
  const sum = a.map((v, i) => v + (b[i] ?? 0));
  const dot = a.reduce((acc, v, i) => acc + v * (b[i] ?? 0), 0);
  const normA = Math.sqrt(a.reduce((acc, v) => acc + v * v, 0));
  const normB = Math.sqrt(b.reduce((acc, v) => acc + v * v, 0));
  const rawCosine = normA > 0 && normB > 0 ? dot / (normA * normB) : 0;
  const cosine = Math.max(-1, Math.min(1, rawCosine));
  return { sum, dot, normA, normB, cosine };
}

// 2. Matrix Multiplication
export function multiplyMatrices(a: number[][], b: number[][]) {
  const rowsA = a.length;
  const colsA = a[0]?.length ?? 0;
  const rowsB = b.length;
  const colsB = b[0]?.length ?? 0;
  if (rowsA === 0 || colsA === 0 || rowsB === 0 || colsB === 0) {
    return { valid: false as const, errorVi: 'Ma trận không được rỗng.' };
  }
  if (a.some((row) => row.length !== colsA) || b.some((row) => row.length !== colsB)) {
    return { valid: false as const, errorVi: 'Ma trận không đều số cột giữa các hàng.' };
  }
  if (colsA !== rowsB) {
    return {
      valid: false as const,
      errorVi: `Lỗi kích thước: không thể nhân (${rowsA}x${colsA}) với (${rowsB}x${colsB}) vì ${colsA} != ${rowsB}.`,
    };
  }
  const result: number[][] = Array.from({ length: rowsA }, (_, r) =>
    Array.from({ length: colsB }, (_, c) => {
      let acc = 0;
      for (let k = 0; k < colsA; k++) {
        acc += (a[r]?.[k] ?? 0) * (b[k]?.[c] ?? 0);
      }
      return Number(acc.toFixed(4));
    }),
  );
  return { valid: true as const, shape: [rowsA, colsB] as [number, number], result };
}

// 3. Linear Regression MSE
export function evaluateLinearRegression(
  points: Array<{ x: number; y: number }>,
  w: number,
  b: number,
) {
  const predictions = points.map((p) => ({
    x: p.x,
    yTrue: p.y,
    yPred: w * p.x + b,
    residual: w * p.x + b - p.y,
  }));
  const mse =
    predictions.reduce((acc, p) => acc + p.residual * p.residual, 0) /
    Math.max(1, predictions.length);
  return { predictions, mse };
}

// 4. Gradient Descent on f(x) = (x - target)^2
export function simulateGradientDescent(options: {
  startX: number;
  targetX?: number;
  learningRate: number;
  steps: number;
}) {
  const target = options.targetX ?? 3;
  let x = options.startX;
  const trace: Array<{ step: number; x: number; loss: number; grad: number }> = [];
  for (let s = 0; s <= options.steps; s++) {
    const loss = (x - target) * (x - target);
    const grad = 2 * (x - target);
    trace.push({ step: s, x, loss, grad });
    x = x - options.learningRate * grad;
    if (!Number.isFinite(x) || Math.abs(x) > 1e6) {
      break;
    }
  }
  const last = trace[trace.length - 1];
  const first = trace[0];
  const diverged = trace.length > 1 && last !== undefined && first !== undefined && last.loss > first.loss + 1e-6;
  const oscillating =
    !diverged &&
    trace.length > 1 &&
    last !== undefined &&
    first !== undefined &&
    first.loss > 1e-9 &&
    last.loss >= first.loss - 1e-9;
  return { trace, diverged, oscillating };
}

function stableSigmoid(z: number): number {
  if (z >= 0) {
    return 1 / (1 + Math.exp(-z));
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

// 5. Decision Boundary
export function evaluateDecisionBoundary(
  samples: Array<{ x1: number; x2: number; label: 0 | 1 }>,
  w1: number,
  w2: number,
  bias: number,
) {
  let correct = 0;
  const evaluated = samples.map((s) => {
    const z = w1 * s.x1 + w2 * s.x2 + bias;
    const prob = stableSigmoid(z);
    const pred: 0 | 1 = prob >= 0.5 ? 1 : 0;
    if (pred === s.label) correct += 1;
    return { ...s, prob, pred, correct: pred === s.label };
  });
  return { evaluated, accuracy: correct / Math.max(1, samples.length) };
}

// 6. Real Polynomial Least-Squares / Ridge Regression via Normal Equations
const POLY_TRAIN_DATA: Array<{ x: number; y: number }> = [
  { x: -1.0, y: 0.22 },
  { x: -0.72, y: -0.19 },
  { x: -0.44, y: 0.16 },
  { x: -0.16, y: -0.28 },
  { x: 0.16, y: 0.18 },
  { x: 0.44, y: -0.14 },
  { x: 0.72, y: 0.48 },
  { x: 1.0, y: 0.78 },
];

const POLY_VAL_DATA: Array<{ x: number; y: number }> = [
  { x: -0.9, y: 0.11 },
  { x: -0.58, y: -0.07 },
  { x: -0.3, y: -0.14 },
  { x: 0.3, y: 0.04 },
  { x: 0.58, y: 0.28 },
  { x: 0.9, y: 0.66 },
];

function polyFeatures(x: number, degree: number): number[] {
  const row = [1];
  let cur = 1;
  for (let d = 1; d <= degree; d++) {
    cur *= x;
    row.push(cur);
  }
  return row;
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i] ?? 0]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r]?.[col] ?? 0) > Math.abs(M[pivot]?.[col] ?? 0)) {
        pivot = r;
      }
    }
    if (pivot !== col) {
      const tmp = M[col]!;
      M[col] = M[pivot]!;
      M[pivot] = tmp;
    }
    const diag = M[col]?.[col] ?? 0;
    const safeDiag = Math.abs(diag) < 1e-12 ? (diag < 0 ? -1e-12 : 1e-12) : diag;
    for (let r = col + 1; r < n; r++) {
      const factor = (M[r]?.[col] ?? 0) / safeDiag;
      for (let c = col; c <= n; c++) {
        M[r]![c] = (M[r]?.[c] ?? 0) - factor * (M[col]?.[c] ?? 0);
      }
    }
  }

  const w = Array.from({ length: n }, () => 0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r]?.[n] ?? 0;
    for (let c = r + 1; c < n; c++) {
      sum -= (M[r]?.[c] ?? 0) * (w[c] ?? 0);
    }
    const diag = M[r]?.[r] ?? 1;
    const safeDiag = Math.abs(diag) < 1e-12 ? (diag < 0 ? -1e-12 : 1e-12) : diag;
    w[r] = sum / safeDiag;
  }
  return w;
}

function evalPoly(weights: number[], x: number): number {
  let acc = 0;
  let xp = 1;
  for (let i = 0; i < weights.length; i++) {
    acc += (weights[i] ?? 0) * xp;
    xp *= x;
  }
  return acc;
}

export function evaluatePolynomialFit(degree: number, ridgeLambda = 0) {
  const clamped = Math.max(1, Math.min(8, Math.round(degree)));
  const safeLambda = Math.max(0, ridgeLambda);
  const dim = clamped + 1;

  // Normal equation (X^T X + lambda * I_no_bias) w = X^T y
  const XtX = Array.from({ length: dim }, () => Array.from({ length: dim }, () => 0));
  const Xty = Array.from({ length: dim }, () => 0);

  for (const pt of POLY_TRAIN_DATA) {
    const phi = polyFeatures(pt.x, clamped);
    for (let i = 0; i < dim; i++) {
      Xty[i] = (Xty[i] ?? 0) + (phi[i] ?? 0) * pt.y;
      for (let j = 0; j < dim; j++) {
        XtX[i]![j] = (XtX[i]?.[j] ?? 0) + (phi[i] ?? 0) * (phi[j] ?? 0);
      }
    }
  }
  for (let i = 1; i < dim; i++) {
    XtX[i]![i] = (XtX[i]?.[i] ?? 0) + safeLambda + 1e-10;
  }
  XtX[0]![0] = (XtX[0]?.[0] ?? 0) + 1e-10;

  const rawWeights = solveLinearSystem(XtX, Xty);
  const weights = rawWeights.map((w) => Number(w.toFixed(4)));

  const trainMseRaw =
    POLY_TRAIN_DATA.reduce((acc, p) => {
      const err = evalPoly(rawWeights, p.x) - p.y;
      return acc + err * err;
    }, 0) / POLY_TRAIN_DATA.length;

  const valMseRaw =
    POLY_VAL_DATA.reduce((acc, p) => {
      const err = evalPoly(rawWeights, p.x) - p.y;
      return acc + err * err;
    }, 0) / POLY_VAL_DATA.length;

  const trainMse = Number(trainMseRaw.toFixed(4));
  const valMse = Number(valMseRaw.toFixed(4));

  const curvePoints: Array<{ x: number; y: number }> = [];
  for (let idx = 0; idx <= 40; idx++) {
    const x = -1.05 + idx * (2.1 / 40);
    curvePoints.push({ x: Number(x.toFixed(3)), y: Number(evalPoly(rawWeights, x).toFixed(4)) });
  }

  const regime =
    clamped <= 1
      ? 'Underfitting (Bias cao)'
      : valMse > trainMse * 2.5 && clamped >= 4
        ? 'Overfitting (Variance cao)'
        : 'Tổng quát hóa tốt (Cân bằng)';

  return {
    degree: clamped,
    ridgeLambda: safeLambda,
    trainMse,
    valMse,
    weights,
    trainPoints: POLY_TRAIN_DATA,
    valPoints: POLY_VAL_DATA,
    curvePoints,
    regime,
  };
}

// 7. Neural Network 2-Layer Forward Pass (ReLU hidden, Sigmoid output + BCE)
export function computeTwoLayerForward(input: [number, number], wHidden: number[][], wOut: [number, number], yTrue: 0 | 1) {
  const z1 = input[0] * (wHidden[0]?.[0] ?? 0) + input[1] * (wHidden[0]?.[1] ?? 0);
  const z2 = input[0] * (wHidden[1]?.[0] ?? 0) + input[1] * (wHidden[1]?.[1] ?? 0);
  const h1 = Math.max(0, z1);
  const h2 = Math.max(0, z2);
  const logit = h1 * wOut[0] + h2 * wOut[1];
  const prob = stableSigmoid(logit);
  const eps = 1e-7;
  const pClip = Math.min(1 - eps, Math.max(eps, prob));
  const bceLoss = -(yTrue * Math.log(pClip) + (1 - yTrue) * Math.log(1 - pClip));
  return { z1, z2, h1, h2, logit, prob, bceLoss };
}

// 8. RGB Pixel Normalization (ImageNet)
export function normalizeRgbPixel(r: number, g: number, b: number) {
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  const scaled = [r / 255, g / 255, b / 255];
  const normalized = scaled.map((v, idx) => Number(((v - (mean[idx] ?? 0)) / (std[idx] ?? 1)).toFixed(4)));
  return { scaled: scaled.map((v) => Number(v.toFixed(4))), normalized };
}

// 9. 2D Convolution with configurable Padding & Stride (defaults: padding=0, stride=1)
export function convolve2DValid(
  image: number[][],
  kernel: number[][],
  padding = 0,
  stride = 1,
): number[][] {
  const imgH = image.length;
  const imgW = image[0]?.length ?? 0;
  const kH = kernel.length;
  const kW = kernel[0]?.length ?? 0;
  const safePad = Math.max(0, Math.floor(padding));
  const safeStride = Math.max(1, Math.floor(stride));

  const paddedH = imgH + 2 * safePad;
  const paddedW = imgW + 2 * safePad;
  if (paddedH < kH || paddedW < kW) return [];

  const outH = Math.floor((paddedH - kH) / safeStride) + 1;
  const outW = Math.floor((paddedW - kW) / safeStride) + 1;

  return Array.from({ length: outH }, (_, r) =>
    Array.from({ length: outW }, (_, c) => {
      let sum = 0;
      for (let kr = 0; kr < kH; kr++) {
        for (let kc = 0; kc < kW; kc++) {
          const ir = r * safeStride + kr - safePad;
          const ic = c * safeStride + kc - safePad;
          const pixel = ir >= 0 && ir < imgH && ic >= 0 && ic < imgW ? (image[ir]?.[ic] ?? 0) : 0;
          sum += pixel * (kernel[kr]?.[kc] ?? 0);
        }
      }
      return Number(sum.toFixed(4));
    }),
  );
}

// 10. Max & Average Pooling 2x2 stride 2
export function pool2D(matrix: number[][], mode: 'max' | 'avg'): number[][] {
  const outH = Math.floor(matrix.length / 2);
  const outW = Math.floor((matrix[0]?.length ?? 0) / 2);
  return Array.from({ length: outH }, (_, r) =>
    Array.from({ length: outW }, (_, c) => {
      const vals = [
        matrix[r * 2]?.[c * 2] ?? 0,
        matrix[r * 2]?.[c * 2 + 1] ?? 0,
        matrix[r * 2 + 1]?.[c * 2] ?? 0,
        matrix[r * 2 + 1]?.[c * 2 + 1] ?? 0,
      ];
      if (mode === 'max') return Math.max(...vals);
      return Number((vals.reduce((a, b) => a + b, 0) / 4).toFixed(4));
    }),
  );
}

// 11. Confusion Matrix & Metrics
export function computeClassificationMetrics(scores: Array<{ prob: number; label: 0 | 1 }>, threshold: number) {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  for (const item of scores) {
    const pred: 0 | 1 = item.prob >= threshold ? 1 : 0;
    if (pred === 1 && item.label === 1) tp += 1;
    else if (pred === 1 && item.label === 0) fp += 1;
    else if (pred === 0 && item.label === 0) tn += 1;
    else fn += 1;
  }
  const total = tp + fp + tn + fn;
  const accuracy = total > 0 ? (tp + tn) / total : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { tp, fp, tn, fn, accuracy, precision, recall, f1 };
}

// 12. Vector Search Top-K
export function rankVectorSearch(
  query: number[],
  corpus: Array<{ id: string; labelVi: string; vector: number[] }>,
  topK: number,
) {
  return corpus
    .map((item) => {
      const rawCosine = computeVectorMetrics(query, item.vector).cosine;
      return {
        id: item.id,
        labelVi: item.labelVi,
        rawCosine,
        similarity: Number(rawCosine.toFixed(4)),
      };
    })
    .sort((a, b) => {
      const diff = b.rawCosine - a.rawCosine;
      if (Math.abs(diff) > 1e-12) return diff;
      return a.id.localeCompare(b.id);
    })
    .slice(0, Math.max(1, topK))
    .map(({ id, labelVi, similarity }) => ({ id, labelVi, similarity }));
}

// 13. Scaled Dot-Product Attention
export function computeScaledDotProductAttention(
  Q: number[][],
  K: number[][],
  V: number[][],
  useSqrtDkScaling = true,
) {
  const dk = Math.max(1, K[0]?.length || Q[0]?.length || 1);
  const scale = useSqrtDkScaling ? Math.sqrt(dk) : 1;
  const rawWeights: number[][] = Q.map((qRow) => {
    if (K.length === 0) return [];
    const rawLogits = K.map((kRow) => {
      let dot = 0;
      for (let i = 0; i < dk; i++) dot += (qRow[i] ?? 0) * (kRow[i] ?? 0);
      return dot / scale;
    });
    const maxLogit = Math.max(...rawLogits);
    const exps = rawLogits.map((l) => Math.exp(l - maxLogit));
    const sumExp = exps.reduce((a, b) => a + b, 0) || 1;
    return exps.map((e) => e / sumExp);
  });

  const weights: number[][] = rawWeights.map((wRow) =>
    wRow.map((w) => Number(w.toFixed(4))),
  );

  const dVal = V[0]?.length ?? 0;
  const output: number[][] = rawWeights.map((wRow) =>
    Array.from({ length: dVal }, (_, col) => {
      let acc = 0;
      for (let j = 0; j < wRow.length; j++) {
        acc += (wRow[j] ?? 0) * (V[j]?.[col] ?? 0);
      }
      return Number(acc.toFixed(4));
    }),
  );

  const flatWeights = weights.flat();
  const maxWeight = flatWeights.length > 0 ? Math.max(...flatWeights) : 0;

  return { weights, output, scaleFactor: Number(scale.toFixed(4)), maxWeight };
}

// 14. RAG Chunking Simulator
export function simulateRagChunking(text: string, chunkSize: number, overlap: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return {
      chunks: [] as string[],
      spans: [] as Array<{ start: number; end: number }>,
      totalWords: 0,
      effectiveOverlap: 0,
      overlapClamped: false,
      estimatedTokens: 0,
    };
  }
  const safeSize = Math.max(3, chunkSize);
  const safeOverlap = Math.min(safeSize - 1, Math.max(0, overlap));
  const overlapClamped = overlap > safeOverlap;
  const step = Math.max(1, safeSize - safeOverlap);
  const chunks: string[] = [];
  const spans: Array<{ start: number; end: number }> = [];
  for (let i = 0; i < words.length; i += step) {
    const end = Math.min(words.length, i + safeSize);
    const slice = words.slice(i, end);
    chunks.push(slice.join(' '));
    spans.push({ start: i, end });
    if (end >= words.length) break;
  }
  return {
    chunks,
    spans,
    totalWords: words.length,
    effectiveOverlap: safeOverlap,
    overlapClamped,
    estimatedTokens: Math.round(words.length * 1.3),
  };
}

// 15. Segmentation IoU & Dice + Rectangular Box Mask Builder
export function buildBoxMask(
  rows: number,
  cols: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
): number[][] {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) =>
      c >= boxX && c < boxX + boxW && r >= boxY && r < boxY + boxH ? 1 : 0,
    ),
  );
}

export function computeSegmentationOverlap(maskPred: number[][], maskGt: number[][]) {
  let intersection = 0;
  let sumPred = 0;
  let sumGt = 0;
  const maxRows = Math.max(maskGt.length, maskPred.length);
  for (let r = 0; r < maxRows; r++) {
    const rowCols = Math.max(maskGt[r]?.length ?? 0, maskPred[r]?.length ?? 0);
    for (let c = 0; c < rowCols; c++) {
      const p = maskPred[r]?.[c] ? 1 : 0;
      const g = maskGt[r]?.[c] ? 1 : 0;
      if (p === 1 && g === 1) intersection += 1;
      sumPred += p;
      sumGt += g;
    }
  }
  const union = sumPred + sumGt - intersection;
  const iou = union > 0 ? intersection / union : 1;
  const dice = sumPred + sumGt > 0 ? (2 * intersection) / (sumPred + sumGt) : 1;
  return { intersection, union, sumPred, sumGt, iou, dice };
}
