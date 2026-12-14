import { examFocus } from '../study/examFocus';
import { coreCases } from '../questions/core';
import { examinable } from '../questions/syllabus';
import {
  titles,
  skipTopics,
  takeaways,
  networkFlow,
  parseTopics,
  parseNotes,
} from './topics';
import network from '../../../materials/network-cases.txt?raw';
import { templates, traceSlot } from '../questions/dynamic';
import { predictions } from '../questions/predictions';
import springNotes from '../../../materials/spring-notes.txt?raw';
import javaNotes from '../../../materials/java-notes.txt?raw';
import springCases from '../../../materials/spring-cases.txt?raw';
import javaCases from '../../../materials/java-cases.txt?raw';
import { parseCases } from '../questions/revision';
import springExtra from '../../../materials/springboot-extra.txt?raw';
import javaExtra from '../../../materials/javaproject-extra.txt?raw';
import index from '../../../materials/index.json';
import spring from '../../../materials/springboot.txt?raw';
import java from '../../../materials/javaproject.txt?raw';
import { parse } from './parser';
import captionFile from '../../../materials/captions.txt?raw';
import sizes from '../../../materials/sizes.json';
import topicFile from '../../../materials/topics.txt?raw';
import { parseGuides } from '../questions/guide';

export type Course = (typeof courses)[number];
export type Chapter = (typeof entries)[number];

const notes = { ...parseNotes(springNotes), ...parseNotes(javaNotes) };
const cases = { ...parseCases(springCases), ...parseCases(javaCases) };

const raw = import.meta.glob('../../../materials/*.md', {
  query: '?raw',
  eager: true,
  import: 'default',
}) as Record<string, string>;
const networkCases = parseCases(network, 2).s1;
const topics = parseTopics(topicFile);
const captions = Object.fromEntries(
  captionFile
    .trim()
    .split('\n')
    .map((row) => {
      const [id, ...labels] = row.split('|');
      return [id, labels];
    }),
);
const guides = [
  ...parseGuides(spring, springExtra),
  ...parseGuides(java, javaExtra),
];
const entries = index.map((item, i) => {
  const id = item.id;
  const isAssignment = id === 's11' || id === 'j11';
  const label = isAssignment
    ? id === 's11'
      ? '추가 과제'
      : '수행평가'
    : 'CH ' + item.title.slice(2, 4);
  const name =
    titles[id] ?? item.title.replace(/^(Ch\d+\.? |추가 과제 : )/, '');
  const blocks = parse(id, raw['../../../materials/' + id + '.md']);
  let n = 0;

  for (const b of blocks) {
    if (b.type === 'image') {
      b.alt = captions[id][n++];
      b.size = (sizes as Record<string, number[]>)[b.body];
    }
  }

  const allCases = [...cases[id], ...(id === 's1' ? networkCases : [])].map(
    (c) => ({
      ...c,
      questions: [...c.questions, ...templates(c.id, c.name)],
    }),
  );
  const skills = coreCases(id);
  const questions = skills.flatMap((skill) => skill.questions);
  const archive = [
    ...questions,
    ...guides[i].questions,
    ...allCases.flatMap((c) => c.questions),
    ...predictions(id),
    traceSlot(id),
  ];

  if (id === 's1') {
    archive.push({ ...traceSlot(id), id: 's1-v2-trace' });
  }

  const concepts = allCases.filter((c) => examinable(c.questions[0]));
  const allTopics = topics[id].map((t, k) => ({
    ...t,
    note: notes[id][k],
    index: k,
  }));
  const studyTopics =
    id === 's1'
      ? networkFlow
      : allTopics.filter((t) => !skipTopics[id]?.includes(t.index));
  return {
    ...item,
    topics: allTopics,
    studyTopics,
    focus: examFocus[id],
    takeaway: takeaways[id],
    examples: id === 's1' ? concepts : [guides[i], ...concepts],
    archive,
    cases: skills,
    guide: { ...guides[i], questions },
    label,
    name,
    blocks,
    later: Number(id.slice(1)) > 6,
  };
});
export const courses = ['SpringBoot', 'JavaProject'].map((name, i) => {
  const path = '/' + name.toLowerCase();
  const chapters = entries.filter((x) => x.id[0] === path[1]);
  return {
    name: name + ' 3-2',
    path,
    chapters,
    reviewPool: chapters.flatMap((ch) => ch.archive.filter(examinable)),
    archive: chapters.flatMap((ch) => ch.archive),
    questions: chapters.flatMap((ch) => ch.guide.questions),
    count: chapters.reduce((sum, c) => sum + c.code, 0),
    theme: i ? 'java' : 'spring',
  };
});
export const backupCourses = courses.map((c) => ({
  ...c,
  questions: c.archive,
}));
