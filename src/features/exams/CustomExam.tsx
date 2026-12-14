import { useStartExam } from './useStartExam';
import { currentPass, reviewChapters } from '../reading/reading';
import { ExamOptions, PresetManager } from './ExamOptions';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  SlidersHorizontal,
  Target,
  ArrowRight,
  CircleHelp,
} from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { types } from '../questions/guide';
import {
  breakdown,
  candidates,
  rules,
  type Rule,
  customExam,
  eligible,
  modes,
  recommendations,
  slot,
  type Exam,
  type Scope,
} from './exam';
import type { Course } from '../courses/catalog';
import type { Props } from '../courses/CourseNav';

export function FocusLink({
  course,
  exams,
  focus,
}: {
  course: Course;
  exams: Exam[];
  focus: string;
}) {
  const weak = recommendations(course.archive, exams);
  const ready = weak.chapters.length > 0;
  return (
    <div className="focus-link">
      <Target size={25} className="shrink-0 text-primary" />
      <div className="grow">
        <strong>
          {ready ? '취약점 중심 맞춤 모의고사' : '직접 만드는 맞춤 모의고사'}
        </strong>
        <p>
          {ready
            ? [
                ...weak.chapters.map(
                  (id) => course.chapters.find((c) => c.id === id)!.label,
                ),
                ...weak.types.map((t) => types[t]),
              ].join('  ·  ')
            : '단원과 유형을 선택해 원하는 만큼 풀어 보세요.'}
        </p>
      </div>
      <Button asChild>
        <Link to={course.path + '/exam?mode=custom&focus=' + focus}>
          {ready ? '추천 문제 구성' : '직접 구성'}
          <ChevronRight />
        </Link>
      </Button>
    </div>
  );
}

function toggle<T>(values: T[], value: T) {
  return values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
}

function labelForFocus(focus: string) {
  if (focus === 'all') {
    return '모든 시험 기록';
  }
  if (Object.hasOwn(modes, focus)) {
    return modes[focus as keyof typeof modes] + ' 기록';
  }

  return focus + '회 기록';
}

export function CustomExam({
  course,
  study,
  focus,
  repeat,
}: { focus: string; repeat: number } & Props) {
  const navigate = useNavigate();
  const { startExam, startError } = useStartExam(course, study);
  const history = study.history?.[course.path] ?? [];
  const previous = history[repeat - 1];
  const active = study.exams?.[slot(course.path, 'custom')];
  const exams =
    focus === 'all'
      ? history
      : history.filter((ex, i) => ex.mode === focus || String(i + 1) === focus);
  const weak = recommendations(course.archive, exams);
  const chapterStats = breakdown(course.archive, exams, 'chapter');
  const typeStats = breakdown(course.archive, exams, 'type');
  const hasWeak = weak.chapters.length > 0;
  const all: Scope = {
    chapters: course.chapters.map((c) => c.id),
    types: types.map((_, i) => i),
  };
  const readingIds =
    focus === 'reading'
      ? reviewChapters(course, currentPass(study.reading?.[course.path]))
      : [];
  const fromReading = readingIds.length > 0;
  const [scope, choose] = useState<Scope>(
    previous?.scope ??
      (fromReading ? { ...all, chapters: readingIds } : hasWeak ? weak : all),
  );
  const [suggested, auto] = useState(hasWeak && !previous?.scope);
  const [amount, setAmount] = useState<string | null>(
    previous?.scope ? String(previous.ids.length) : null,
  );
  const [replace, confirm] = useState(false);
  const [rule, setRule] = useState<Rule>(previous?.rule ?? 'standard');
  const pool = eligible(course.questions, scope);
  const available = candidates(pool, rule, study.summary).length;
  const size = amount === null ? Math.min(10, available) : Number(amount);
  const exceeds = available > 0 && size > available;
  const error = !scope.chapters.length
    ? '단원을 하나 이상 선택하세요.'
    : !scope.types.length
      ? '문제 유형을 하나 이상 선택하세요.'
      : !available
        ? rule === 'recent'
          ? '최근 문제 제외 후 남은 문항이 없습니다. 범위나 출제 방식을 바꿔 주세요.'
          : rule === 'unseen'
            ? '미풀이 문제가 없습니다. 범위나 출제 방식을 바꿔 주세요.'
            : '이 조합에 해당하는 문제가 없습니다.'
        : exceeds
          ? '최대 ' + available + '문항을 풀 수 있습니다.'
          : !Number.isInteger(size) || size < 1
            ? available === 1
              ? '문항 수에 1을 입력하세요.'
              : '1~' + available + ' 사이의 정수를 입력하세요.'
            : '';

  function change(next: Scope, recommended = false) {
    choose(next);
    auto(recommended);
    const limit = candidates(
      eligible(course.questions, next),
      rule,
      study.summary,
    ).length;

    if (recommended || !limit) {
      setAmount(null);
    } else if (amount !== null && Number(amount) > limit) {
      setAmount(String(limit));
    }
  }

  function start() {
    if (error) {
      return;
    }

    confirm(false);
    const created = customExam(
      course.questions,
      scope,
      size,
      suggested ? focus : undefined,
      rule,
      study.results,
    );

    if (startExam(created)) {
      navigate(course.path + '/exam?mode=custom', { replace: true });
      window.scrollTo(0, 0);
    }
  }

  const resetChapters = scope.chapters.length === all.chapters.length;
  const resetTypes = scope.types.length === types.length;
  return (
    <div className="custom-builder">
      {active && (
        <Link
          to={course.path + '/exam?mode=custom'}
          className="my-4 block text-sm font-medium text-primary">
          진행 중인 맞춤 모의고사 이어 풀기 →
        </Link>
      )}
      <PresetManager
        course={course}
        study={study}
        settings={{ scope, size, rule }}
        disabled={!!error}
        load={(preset) => {
          choose(preset.scope);
          setAmount(String(preset.size));
          setRule(preset.rule);
          auto(false);
        }}
      />
      <div className="custom-intro">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="mr-auto flex items-center gap-2">
            <Target size={19} />
            {suggested ? '취약점 추천' : '직접 구성'}
          </strong>
          {hasWeak && (
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                suggested
                  ? change({ chapters: [], types: [] })
                  : change(weak, true)
              }>
              {suggested ? '직접 선택하기' : '추천 범위 적용'}
            </Button>
          )}
        </div>
        <p>
          {fromReading
            ? '전체 흐름 학습에서 다시 읽기 또는 이해 부족으로 표시한 단원을 선택했습니다. 단원과 유형, 문항 수를 변경할 수 있습니다.'
            : hasWeak
              ? labelForFocus(focus) +
                '에서 오답이 있는 범위 중 정답률이 낮은 단원 최대 3개와 유형 최대 2개를 추천합니다.'
              : exams.length
                ? '선택한 기록에 오답이 없습니다. 원하는 범위를 직접 골라 보세요.'
                : '아직 채점한 시험이 없습니다. 단원과 유형을 직접 선택하세요.'}
        </p>
        {hasWeak && (
          <p>
            각 항목의 숫자는 정답률입니다. 추천 범위도 자유롭게 바꿀 수
            있습니다.
          </p>
        )}
        {previous?.scope && <p>{repeat}회와 같은 출제 조건을 불러왔습니다.</p>}
      </div>
      <div className="config-heading">
        <h2>
          단원 <span>{scope.chapters.length}개</span>
        </h2>
        <button
          onClick={() =>
            change({ ...scope, chapters: resetChapters ? [] : all.chapters })
          }>
          {resetChapters ? '단원 전체 해제' : '단원 전체 선택'}
        </button>
      </div>
      <div className="scope-options" role="group" aria-label="출제 단원">
        {course.chapters.map((c) => {
          const stat = chapterStats.find((r) => r.key === c.id);
          return (
            <label key={c.id}>
              <input
                type="checkbox"
                checked={scope.chapters.includes(c.id)}
                onChange={() =>
                  change({ ...scope, chapters: toggle(scope.chapters, c.id) })
                }
              />
              <span>
                <small>{c.label}</small>
                {c.name}
              </span>
              {stat && <b>{Math.round(stat.rate * 100)}%</b>}
            </label>
          );
        })}
      </div>
      <div className="config-heading">
        <h2>
          문제 유형 <span>{scope.types.length}개</span>
        </h2>
        <button
          onClick={() =>
            change({ ...scope, types: resetTypes ? [] : all.types })
          }>
          {resetTypes ? '유형 전체 해제' : '유형 전체 선택'}
        </button>
      </div>
      <div
        className="scope-options kind-options"
        role="group"
        aria-label="출제 유형">
        {types.map((name, i) => {
          const stat = typeStats.find((r) => r.key === i);
          return (
            <label key={name}>
              <input
                type="checkbox"
                checked={scope.types.includes(i)}
                onChange={() =>
                  change({ ...scope, types: toggle(scope.types, i) })
                }
              />
              <span>{name}</span>
              {stat && <b>{Math.round(stat.rate * 100)}%</b>}
            </label>
          );
        })}
      </div>

      <ExamOptions
        pool={pool}
        results={study.summary}
        rule={rule}
        setRule={setRule}
      />
      <div className="config-heading">
        <h2>문항 수</h2>
        <span aria-live="polite">최대 {available}문항</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          min={1}
          max={available}
          disabled={!available}
          className="count-input"
          aria-label="문항 수"
          aria-describedby="scope-message"
          value={amount ?? size}
          onChange={(e) => setAmount(e.target.value)}
        />
        {[5, 10, 20]
          .filter((n) => n < available)
          .map((n) => (
            <Button
              key={n}
              size="sm"
              variant={size === n ? 'secondary' : 'outline'}
              onClick={() => setAmount(String(n))}>
              {n}문항
            </Button>
          ))}
        <Button
          size="sm"
          disabled={!available}
          variant={available === size ? 'secondary' : 'outline'}
          onClick={() => setAmount(String(available))}>
          모두 풀기
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        선택한 단원과 유형에 모두 해당하는 핵심 문제를 중복 없이 뽑습니다.
        답안은 자동 저장되며 서술형은 제출 후 직접 채점합니다.
      </p>
      {startError}
      <div className="custom-summary">
        <div aria-live="polite" id="scope-message">
          {error ? (
            <span className="flex items-center gap-2 text-sm">
              <CircleHelp size={17} />
              {error}
              {exceeds && (
                <button
                  type="button"
                  className="shrink-0 font-semibold text-primary"
                  onClick={() => setAmount(String(available))}>
                  {available}문항으로 변경
                </button>
              )}
            </span>
          ) : (
            <>
              <strong>{size}문항</strong>
              <small>
                {scope.chapters.length}개 단원 · {scope.types.length}개 유형 중
                출제
              </small>
            </>
          )}
        </div>
        <Button
          className="ml-auto"
          type="submit"
          variant="outline"
          form="preset-save"
          disabled={!!error}>
          설정 저장
        </Button>
        <Button
          disabled={!!error}
          onClick={() => (active ? confirm(true) : start())}>
          모의고사 시작
          <ArrowRight />
        </Button>
      </div>
      {replace && (
        <Dialog
          title="진행 중인 맞춤 시험을 교체할까요?"
          onClose={() => confirm(false)}>
          <div className="p-6">
            <p>
              기존 맞춤 시험의 미완료 답안과 채점 상태가 사라집니다. 완료한
              기록은 유지됩니다.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => confirm(false)}>
                취소
              </Button>
              <Button onClick={start}>새 시험 시작</Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

export function ScopeInfo({ course, exam }: { course: Course; exam: Exam }) {
  const scope = exam.scope;

  if (!scope) {
    return exam.rule && exam.rule !== 'standard' ? (
      <p className="my-3 text-sm text-muted-foreground">
        {rules[exam.rule]} · {exam.ids.length}문항
      </p>
    ) : null;
  }

  return (
    <details className="my-4 rounded-xl bg-muted px-4 py-3 text-left text-sm">
      <summary className="flex items-center gap-2 font-semibold">
        <SlidersHorizontal size={15} />
        {exam.source ? '취약점 추천' : '직접 구성'} · {scope.chapters.length}개
        단원 · {scope.types.length}개 유형
        <ChevronRight className="ml-auto" size={15} />
      </summary>
      <p className="mt-2">
        {rules[exam.rule ?? 'standard']} · {exam.ids.length}문항
      </p>
      {exam.source && <p className="mt-2">{labelForFocus(exam.source)} 기준</p>}
      <p className="mt-2">
        {course.chapters
          .filter((c) => scope.chapters.includes(c.id))
          .map((c) => c.label)
          .join(', ')}
      </p>
      <p>{scope.types.map((i) => types[i]).join(', ')}</p>
    </details>
  );
}
