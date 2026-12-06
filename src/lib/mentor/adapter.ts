export interface AiMentorConfig {
  enabled: boolean;
  providerLabel: string;
  endpointUrl: string | null;
}

export interface AiMentorResponse {
  status: 'disabled' | 'blocked_exam_mode' | 'unavailable';
  messageVi: string;
}

/**
 * Disabled-by-default AI Mentor adapter (Anti-AI-Dependency policy).
 * AI Forge V3 never calls external LLMs silently or during Exam Mode.
 */
export const DEFAULT_AI_MENTOR_CONFIG: AiMentorConfig = {
  enabled: false,
  providerLabel: 'Chế độ tự lực (Authored Hints Only)',
  endpointUrl: null,
};

export async function requestMentorHint(options: {
  config: AiMentorConfig;
  examMode: boolean;
}): Promise<AiMentorResponse> {
  if (options.examMode) {
    return {
      status: 'blocked_exam_mode',
      messageVi:
        'Chế độ Exam Mode đang bật: toàn bộ gợi ý AI đều bị khóa để đảm bảo đánh giá Mastery trung thực.',
    };
  }

  if (!options.config.enabled || !options.config.endpointUrl) {
    return {
      status: 'disabled',
      messageVi:
        'AI Mentor đang tắt mặc định để chống lệ thuộc AI. Hãy dùng thang gợi ý 6 cấp độ đã biên soạn sẵn và tự đọc traceback trước.',
    };
  }

  return {
    status: 'unavailable',
    messageVi:
      'Kết nối AI Mentor tùy chọn chưa được cấu hình endpoint cục bộ trong phiên bản offline này.',
  };
}
