import { useState } from 'react';
import { Check, FolderOpen, Save, Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { rules, type Preset, type Rule } from './exam';
import type { Question } from '../questions/guide';
import type { Props } from '../courses/CourseNav';

type PresetProps = Props & {
  settings: Omit<Preset, 'name'>;
  load: (p: Preset) => void;
  disabled: boolean;
};

export function ExamOptions({
  pool,
  results,
  rule,
  setRule,
  wrongOnly = false,
}: {
  pool: Question[];
  results: Record<string, boolean>;
  rule: Rule;
  setRule: (v: Rule) => void;
  wrongOnly?: boolean;
}) {
  const unseen = pool.filter((q) => results[q.id] === undefined).length;
  const wrong = pool.filter((q) => results[q.id] === false).length;
  return (
    <div className="mt-6">
      <h2 className="text-[19px]">출제 방식</h2>
      {!wrongOnly && pool.some((q) => q.dynamic) && rule !== 'standard' && (
        <p className="mt-1 text-sm text-muted-foreground">
          핵심 문제는 같은 생성 규칙을 한 문항으로 셉니다. 틀렸던 조건 그대로
          풀려면 오답 모의고사를 선택하세요.
        </p>
      )}
      <div className="rule-buttons" role="group" aria-label="출제 방식">
        {(Object.keys(rules) as Rule[])
          .filter((k) => !wrongOnly || (k !== 'unseen' && k !== 'recent'))
          .map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={k === rule}
              onClick={() => setRule(k)}>
              {k === rule && <Check size={16} />}
              {rules[k]}
            </button>
          ))}
      </div>
      <p
        className="text-sm text-muted-foreground leading-relaxed"
        aria-live="polite">
        {rule === 'recent'
          ? '이 과목에서 최근 채점한 서로 다른 10문항을 범위에서 제외합니다.'
          : rule === 'standard'
            ? wrongOnly
              ? '선택한 오답만 무작위로 출제합니다.'
              : '미풀이 ' + unseen + '문항 · 최근 오답 ' + wrong + '문항'
            : rule === 'unseen'
              ? '단원 연습과 시험에서 채점한 ' +
                (pool.length - unseen) +
                '문항을 제외합니다. 미풀이 ' +
                unseen +
                '문항이 남습니다.'
              : wrong
                ? '최근 오답 ' +
                  wrong +
                  '문항에서 먼저 뽑고, 부족한 수는 나머지 문제로 채웁니다.'
                : '최근 오답이 없어 기본 방식으로 출제합니다.'}
      </p>
    </div>
  );
}

export function PresetManager({
  course,
  study,
  settings,
  load,
  disabled,
}: PresetProps) {
  const saved = study.presets?.[course.path] ?? [];
  const [action, open] = useState<'save' | 'delete'>();
  const [draft, setDraft] = useState('');
  const [loaded, select] = useState('');
  const [message, notify] = useState('');
  const name = draft.trim();
  const existing = saved.find((s) => s.name === name);
  const current = saved.find((s) => s.name === loaded);

  const summary = ({ scope, size, rule }: Omit<Preset, 'name'>) =>
    scope.chapters.length +
    '개 단원 · ' +
    scope.types.length +
    '개 유형 · ' +
    size +
    '문항 · ' +
    rules[rule];

  function save() {
    if (!name || disabled) {
      return;
    }

    study.updatePreset(course.path, name, { ...settings, name });
    select(name);
    document
      .querySelector('.preset-panel')
      ?.scrollIntoView({ block: 'center' });
    notify('‘' + name + '’ 설정을 저장했습니다.');
    open(undefined);
  }

  function remove() {
    study.updatePreset(course.path, name);

    if (loaded === name) {
      select('');
    }

    notify('‘' + name + '’ 설정을 삭제했습니다.');
    open(undefined);
  }

  return (
    <>
      <div className="preset-panel">
        <form
          id="preset-save"
          onSubmit={(e) => {
            e.preventDefault();
            setDraft(current?.name ?? '');
            open('save');
          }}
          className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg">
            <FolderOpen className="text-primary" size={19} />
            저장한 설정 {saved.length}
          </h2>
          <Button size="sm" variant="outline" disabled={disabled} type="submit">
            <Save />
            설정 저장
          </Button>
        </form>
        {saved.length ? (
          <div className="preset-list">
            {saved.map((item) => (
              <div key={item.name}>
                <button
                  className="preset-apply"
                  type="button"
                  onClick={() => {
                    select(item.name);
                    load(item);
                    notify('‘' + item.name + '’ 설정을 불러왔습니다.');
                  }}>
                  <span>
                    <strong>{item.name}</strong>
                    <small>{summary(item)}</small>
                  </span>
                  <span className="shrink-0 text-sm font-medium text-primary">
                    불러오기
                  </span>
                </button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-muted-foreground"
                  aria-label={item.name + ' 설정 삭제'}
                  onClick={() => {
                    setDraft(item.name);
                    open('delete');
                  }}>
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            단원, 유형, 문항 수와 출제 방식을 이 과목에 저장할 수 있습니다.
          </p>
        )}
        {message && (
          <p className="mt-2 text-sm text-primary" role="status">
            {study.failed
              ? '브라우저 저장 공간을 확인하세요. 현재 창에서만 변경됩니다.'
              : message}
          </p>
        )}
      </div>
      {action && (
        <Dialog
          title={
            action === 'save' ? '맞춤 설정 저장' : '저장한 설정을 삭제할까요?'
          }
          onClose={() => open(undefined)}>
          <form
            className="space-y-4 p-6"
            onSubmit={(e) => {
              e.preventDefault();

              if (action === 'save') {
                save();
              } else {
                remove();
              }
            }}>
            {action === 'save' ? (
              <>
                <label className="block font-medium">
                  설정 이름
                  <input
                    className="answer mt-2"
                    placeholder="예) 7~9장 코드 빈칸 복습"
                    maxLength={50}
                    autoComplete="off"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                </label>
                <div className="rounded-xl bg-muted p-4">
                  <strong>{course.name}</strong>
                  <p className="mt-1 text-sm">{summary(settings)}</p>
                </div>
                {existing && (
                  <p className="text-sm text-muted-foreground">
                    같은 이름의 설정이 있습니다. 새로 저장하려면 이름을 바꿔
                    주세요.
                  </p>
                )}
              </>
            ) : (
              <p>
                ‘{name}’ 설정만 삭제합니다. 진행 중인 시험과 성적 기록은
                유지됩니다.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                type="button"
                onClick={() => open(undefined)}>
                취소
              </Button>
              <Button
                type="submit"
                disabled={action === 'save' && (!name || disabled)}>
                {action === 'delete' ? '삭제' : existing ? '덮어쓰기' : '저장'}
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
