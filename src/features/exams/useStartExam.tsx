import { useState } from 'react';
import { Dialog } from '@/shared/ui/dialog';
import type { Course } from '../courses/catalog';
import type { Study } from '../records/useStudy';
import { prepare } from '../generation/prepare';
import type { Exam } from './exam';

export function useStartExam(course: Course | undefined, study: Study) {
  const [failed, setFailed] = useState(false);

  function startExam(draft: Exam) {
    if (!course) {
      return false;
    }

    let exam: Exam;

    try {
      exam = prepare(draft, course.path, course.archive, study.book);
    } catch {
      setFailed(true);
      return false;
    }

    study.saveExam(course.path, exam.mode, exam);
    return true;
  }

  const startError = failed && (
    <Dialog title="출제 범위 확인" onClose={() => setFailed(false)}>
      <p className="p-5">
        새 문항을 충분히 만들지 못했습니다. 범위를 조정하거나 다시 시작해
        주세요. 기존 시험은 유지됩니다.
      </p>
    </Dialog>
  );
  return { startExam, startError };
}
