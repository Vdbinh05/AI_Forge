/**
 * Deterministic local execution receipt generator & verifier (AIFORGE-RECEIPT-V1).
 * Uses pure TypeScript RFC 6234 SHA-256 + RFC 2104 HMAC-SHA256 so Node CLI scripts
 * and browser client components share identical cryptographic digests without network calls.
 *
 * Security & Trust Boundary Note:
 * Because AI Forge V3 is a zero-backend local-first IDE running entirely on the learner's machine,
 * `LOCAL_RECEIPT_HMAC_KEY` protects against accidental pasting of wrong exercise/project receipts,
 * unmodified starter files, partial skipped runs, or mismatched editor buffers — NOT against an
 * adversarial local user who modifies their own client source code. Real competence is proven via
 * unassisted Mastery Gates and live defense of portfolio projects.
 */

import projectStarterHashesJson from './projectStarterHashes.json';

const LOCAL_RECEIPT_HMAC_KEY = 'AIFORGE_V2_LOCAL_VERIFY_SECRET_V1';

export const UNMODIFIED_PROJECT_STARTER_HASHES: Record<string, string> =
  projectStarterHashesJson.starter;

export const EXPECTED_PROJECT_TEST_COUNTS: Record<string, number> =
  projectStarterHashesJson.expectedTests;

export function normalizeReceiptSourceText(source: string): string {
  return source.replace(/\r\n?/g, '\n').trim();
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

export function sha256Bytes(input: Uint8Array): Uint8Array {
  const bitLen = input.length * 8;
  const paddedLen = Math.ceil((input.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(input);
  padded[input.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15]!, 7) ^ rotr(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3);
      const s1 = rotr(w[i - 2]!, 17) ^ rotr(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = [h[0]!, h[1]!, h[2]!, h[3]!, h[4]!, h[5]!, h[6]!, h[7]!];
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i]! + w[i]!) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0]! + a) >>> 0;
    h[1] = (h[1]! + b) >>> 0;
    h[2] = (h[2]! + c) >>> 0;
    h[3] = (h[3]! + d) >>> 0;
    h[4] = (h[4]! + e) >>> 0;
    h[5] = (h[5]! + f) >>> 0;
    h[6] = (h[6]! + g) >>> 0;
    h[7] = (h[7]! + hh) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) {
    outView.setUint32(i * 4, h[i]!, false);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i]!.toString(16).padStart(2, '0');
  }
  return hex;
}

export function sha256Hex(text: string): string {
  return bytesToHex(sha256Bytes(new TextEncoder().encode(text)));
}

export function hmacSha256Hex(key: string, message: string): string {
  const enc = new TextEncoder();
  let keyBytes: Uint8Array = enc.encode(key);
  if (keyBytes.length > 64) {
    keyBytes = sha256Bytes(keyBytes);
  }
  const blockKey = new Uint8Array(64);
  blockKey.set(keyBytes);

  const oKeyPad = new Uint8Array(64);
  const iKeyPad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    oKeyPad[i] = blockKey[i]! ^ 0x5c;
    iKeyPad[i] = blockKey[i]! ^ 0x36;
  }

  const msgBytes = enc.encode(message);
  const inner = new Uint8Array(64 + msgBytes.length);
  inner.set(iKeyPad);
  inner.set(msgBytes, 64);
  const innerHash = sha256Bytes(inner);

  const outer = new Uint8Array(64 + 32);
  outer.set(oKeyPad);
  outer.set(innerHash, 64);
  return bytesToHex(sha256Bytes(outer));
}

function receiptPayload(options: {
  exerciseId: string;
  codeSha256Prefix: string;
  passedTests: number;
  totalTests: number;
  mutantsVerified: number;
}): string {
  return `aiforge-receipt-v1|${options.exerciseId}|${options.codeSha256Prefix}|${options.passedTests}|${options.totalTests}|${options.mutantsVerified}`;
}

export function createLocalExerciseReceipt(options: {
  exerciseId: string;
  code: string;
  passedTests: number;
  totalTests: number;
  mutantsVerified: boolean;
}): string {
  const normalizedCode = normalizeReceiptSourceText(options.code);
  const codeSha256Prefix = sha256Hex(normalizedCode).slice(0, 16);
  const mutantsNum = options.mutantsVerified ? 1 : 0;
  const payload = receiptPayload({
    exerciseId: options.exerciseId,
    codeSha256Prefix,
    passedTests: options.passedTests,
    totalTests: options.totalTests,
    mutantsVerified: mutantsNum,
  });
  const sig = hmacSha256Hex(LOCAL_RECEIPT_HMAC_KEY, payload).slice(0, 24);
  return `AIFORGE-RECEIPT-V1:${options.exerciseId}:${codeSha256Prefix}:${options.passedTests}:${options.totalTests}:${mutantsNum}:${sig}`;
}

export interface ParsedReceiptResult {
  valid: boolean;
  exerciseId?: string;
  codeSha256Prefix?: string;
  passedTests?: number;
  totalTests?: number;
  errorVi?: string;
}

export function verifyLocalExerciseReceipt(
  rawReceipt: string,
  expectedExerciseId: string,
  expectedCode?: string,
): ParsedReceiptResult {
  const trimmed = rawReceipt.trim();
  if (!trimmed) {
    return { valid: false, errorVi: 'Vui lòng dán chuỗi biên lai AIFORGE-RECEIPT-V1 từ CLI.' };
  }
  const parts = trimmed.split(':');
  if (parts.length !== 7 || parts[0] !== 'AIFORGE-RECEIPT-V1') {
    return {
      valid: false,
      errorVi: 'Định dạng biên lai không hợp lệ (phải bắt đầu bằng AIFORGE-RECEIPT-V1:...).',
    };
  }
  const [, exerciseId, codeSha256Prefix, passedStr, totalStr, mutantsStr, sig] = parts;
  if (!exerciseId || exerciseId !== expectedExerciseId) {
    return {
      valid: false,
      errorVi: `Biên lai thuộc bài tập "${exerciseId || '?'}" chứ không khớp bài "${expectedExerciseId}".`,
    };
  }
  if (!codeSha256Prefix || !/^[0-9a-f]{16}$/.test(codeSha256Prefix)) {
    return { valid: false, errorVi: 'Mã băm mã nguồn trong biên lai không hợp lệ.' };
  }
  if (typeof expectedCode === 'string') {
    const normalizedEditorCode = normalizeReceiptSourceText(expectedCode);
    const currentPrefix = sha256Hex(normalizedEditorCode).slice(0, 16);
    if (codeSha256Prefix !== currentPrefix) {
      return {
        valid: false,
        errorVi:
          'Mã nguồn hiện tại trong khung soạn thảo không khớp với tệp đã tạo biên lai. Hãy dán đúng code bạn đã kiểm tra bằng `npm run verify:exercise` vào khung code rồi xác nhận lại.',
      };
    }
  }
  const passedTests = Number(passedStr);
  const totalTests = Number(totalStr);
  const mutantsVerified = Number(mutantsStr);
  if (
    !Number.isInteger(passedTests) ||
    !Number.isInteger(totalTests) ||
    totalTests <= 0 ||
    passedTests !== totalTests ||
    mutantsVerified !== 1
  ) {
    return {
      valid: false,
      errorVi: 'Biên lai chưa đạt toàn bộ test case và kiểm tra negativeMutants.',
    };
  }
  if (!sig || !/^[0-9a-f]{24}$/.test(sig)) {
    return { valid: false, errorVi: 'Chữ ký xác thực trong biên lai không hợp lệ.' };
  }

  const expectedSig = hmacSha256Hex(
    LOCAL_RECEIPT_HMAC_KEY,
    receiptPayload({
      exerciseId,
      codeSha256Prefix,
      passedTests,
      totalTests,
      mutantsVerified,
    }),
  ).slice(0, 24);

  if (sig !== expectedSig) {
    return {
      valid: false,
      errorVi: 'Chữ ký biên lai không khớp — hãy chạy lại `npm run verify:exercise` để lấy biên lai hợp lệ.',
    };
  }

  return {
    valid: true,
    exerciseId,
    codeSha256Prefix,
    passedTests,
    totalTests,
  };
}

function projectReceiptPayload(options: {
  projectId: string;
  filesSha256Prefix: string;
  ranTests: number;
  skippedTests: number;
}): string {
  return `aiforge-project-receipt-v1|${options.projectId}|${options.filesSha256Prefix}|${options.ranTests}|${options.skippedTests}`;
}

export function createLocalProjectReceipt(options: {
  projectId: string;
  filesDigestSource: string;
  ranTests: number;
  skippedTests: number;
}): string {
  const filesSha256Prefix = sha256Hex(normalizeReceiptSourceText(options.filesDigestSource)).slice(0, 16);
  const payload = projectReceiptPayload({
    projectId: options.projectId,
    filesSha256Prefix,
    ranTests: options.ranTests,
    skippedTests: options.skippedTests,
  });
  const sig = hmacSha256Hex(LOCAL_RECEIPT_HMAC_KEY, payload).slice(0, 24);
  return `AIFORGE-PROJECT-RECEIPT-V1:${options.projectId}:${filesSha256Prefix}:${options.ranTests}:${options.skippedTests}:${sig}`;
}

export interface ParsedProjectReceiptResult {
  valid: boolean;
  projectId?: string;
  filesSha256Prefix?: string;
  ranTests?: number;
  skippedTests?: number;
  errorVi?: string;
}

export function verifyLocalProjectReceipt(
  rawText: string,
  expectedProjectId: string,
): ParsedProjectReceiptResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      valid: false,
      errorVi:
        'Vui lòng chạy lệnh `npm run verify:project -- <projectId>` trong PowerShell và dán chuỗi biên lai `AIFORGE-PROJECT-RECEIPT-V1:...` vào đây.',
    };
  }
  const tokenMatch = trimmed.match(/AIFORGE-PROJECT-RECEIPT-V1:[^\s]+/);
  if (!tokenMatch) {
    return {
      valid: false,
      errorVi:
        'Không tìm thấy chuỗi biên lai `AIFORGE-PROJECT-RECEIPT-V1:...`. Lưu ý: văn bản log tự gõ như "Ran 1 test OK" không đủ để tự đối chiếu kết quả thực thi cục bộ — hãy chạy `npm run verify:project -- ' +
        expectedProjectId +
        '` để sinh biên lai xác nhận.',
    };
  }
  const parts = tokenMatch[0].split(':');
  if (parts.length !== 6 || parts[0] !== 'AIFORGE-PROJECT-RECEIPT-V1') {
    return {
      valid: false,
      errorVi: 'Định dạng biên lai dự án không hợp lệ (cần AIFORGE-PROJECT-RECEIPT-V1:...).',
    };
  }
  const [, projectId, filesSha256Prefix, ranStr, skippedStr, sig] = parts;
  if (!projectId || projectId !== expectedProjectId) {
    return {
      valid: false,
      errorVi: `Biên lai thuộc dự án "${projectId || '?'}" chứ không khớp "${expectedProjectId}".`,
    };
  }
  if (!filesSha256Prefix || !/^[0-9a-f]{16}$/.test(filesSha256Prefix)) {
    return { valid: false, errorVi: 'Mã băm tệp dự án trong biên lai không hợp lệ.' };
  }
  if (UNMODIFIED_PROJECT_STARTER_HASHES[projectId] === filesSha256Prefix) {
    return {
      valid: false,
      errorVi:
        'Biên lai dự án trỏ tới khung mã starter/ nguyên bản chưa chỉnh sửa — hãy tự hoàn thiện các mục TODO trước khi xác nhận.',
    };
  }
  const ranTests = Number(ranStr);
  const skippedTests = Number(skippedStr);
  if (
    !Number.isInteger(ranTests) ||
    !Number.isInteger(skippedTests) ||
    ranTests <= 0 ||
    skippedTests < 0 ||
    ranTests <= skippedTests
  ) {
    return {
      valid: false,
      errorVi: 'Biên lai dự án chưa ghi nhận số bài kiểm thử thực thi thành công hợp lệ.',
    };
  }
  if (skippedTests > 0) {
    return {
      valid: false,
      errorVi: `Biên lai dự án ghi nhận ${skippedTests}/${ranTests} bài kiểm thử bị bỏ qua (skipped) do thiếu thư viện Python — hãy chạy trên môi trường .venv đầy đủ của dự án (0 skipped).`,
    };
  }
  const expectedMinTests = EXPECTED_PROJECT_TEST_COUNTS[projectId];
  if (typeof expectedMinTests === 'number' && ranTests < expectedMinTests) {
    return {
      valid: false,
      errorVi: `Biên lai dự án chỉ chạy ${ranTests}/${expectedMinTests} bài kiểm thử chuẩn của "${projectId}" — hãy chạy đầy đủ bộ kiểm thử gốc của dự án.`,
    };
  }
  if (!sig || !/^[0-9a-f]{24}$/.test(sig)) {
    return { valid: false, errorVi: 'Chữ ký xác thực biên lai dự án không hợp lệ.' };
  }
  const expectedSig = hmacSha256Hex(
    LOCAL_RECEIPT_HMAC_KEY,
    projectReceiptPayload({
      projectId,
      filesSha256Prefix,
      ranTests,
      skippedTests,
    }),
  ).slice(0, 24);
  if (sig !== expectedSig) {
    return {
      valid: false,
      errorVi:
        'Chữ ký biên lai dự án không khớp — hãy chạy lại `npm run verify:project -- ' +
        expectedProjectId +
        '` sau khi toàn bộ unit test đạt PASS.',
    };
  }
  return {
    valid: true,
    projectId,
    filesSha256Prefix,
    ranTests,
    skippedTests,
  };
}
