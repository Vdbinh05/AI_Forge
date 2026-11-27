'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { VERTICAL_EXERCISES } from '@/lib/content/curriculum';
import { ExerciseCard } from '@/components/ExerciseCard';

export default function PracticeExerciseDetailPage() {
  const params = useParams<{ exerciseId: string }>();
  const exerciseId = params?.exerciseId ?? '';
  const exercise = VERTICAL_EXERCISES.find((ex) => ex.id === exerciseId);

  if (!exercise) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Không tìm thấy bài tập: {exerciseId}</h1>
        <Link href="/practice" className="btn-secondary no-underline">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Quay lại kho luyện tập</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/practice" className="text-xs font-medium no-underline hover:underline" style={{ color: 'var(--accent)' }}>
          ← Quay lại danh sách luyện tập
        </Link>
        <Link href={`/learn/${exercise.lessonId}`} className="text-xs font-medium no-underline hover:underline" style={{ color: 'var(--accent)' }}>
          Xem lại lý thuyết bài {exercise.lessonId} →
        </Link>
      </div>

      <ExerciseCard exercise={exercise} />
    </div>
  );
}
