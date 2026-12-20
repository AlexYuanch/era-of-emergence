import { useState, type ReactNode } from 'react'
import { ArrowRight, GraduationCap } from 'lucide-react'
import { distillQuote, distillReference, fractions } from '../../game/distillation'
import { tr } from '../../i18n'
import type { Parallel } from '../../lab'
import { FINAL_TURN, decimal, modes, pct, short, when, yuan } from '../../game/format'
import { outlook } from '../../game/business'
import { Radar } from '../evaluation/Radar'
import type { PanelProps } from '../contracts'
import { Command, Hint, Line, Link, Pick, Segmented, Source } from '../Elements'
import { sourceName } from '../Provenance'
import { Network } from '../operations/Graphics'

export function Distill({ game: s, open, dispatch, children }: PanelProps & { children: ReactNode }) {
  const teachers = s.models.filter(m => !m.teacher).reverse()
  const first = teachers.find(m => distillReference(m).turn <= s.turn) ?? teachers[0]
  const [id, select] = useState(first.id)
  const teacher = teachers.find(m => m.id === id) ?? first
  const [ratio, setRatio] = useState<(typeof fractions)[number]>(0.5)
  const [parallel, setParallel] = useState<Parallel>(teacher.parallel)
  const [name, setName] = useState('')
  const { job, proof, before, after, error, status } = distillQuote(s, teacher, ratio, parallel, name)
  const forecast = outlook({ ...s, job, cash: s.cash - job.cost })
  const student = job.model
  const available = proof.turn <= s.turn
  return (
    <div className="workspace distillation">
      <div className="spread">
        <section className="stack">
          <div className="bar wrap">
            <h3>
              <span>
                <GraduationCap size={18} /> {tr('蒸馏小模型', 'Train a student')}
              </span>
            </h3>
            {available ? (
              <Source url={proof.url}>
                {proof.date} · {teacher.route === 'encoder' ? 'DistilBERT' : 'MiniLLM'}
              </Source>
            ) : (
              <small>
                {when(proof.turn)} {tr('开放', 'unlock')}
              </small>
            )}
          </div>
          <Pick
            label={tr('教师模型', 'Teacher')}
            value={teacher.id}
            options={teachers.map(m => [m.id, m.name + ' · ' + m.params + 'B'])}
            onChange={v => select(v)}
          />
          <div className="stack tight">
            <label className="field-name">{tr('保留的激活参数比例', 'Share of active parameters')}</label>
            <Segmented
              label={tr('压缩比', 'Student size')}
              value={ratio}
              onChange={setRatio}
              options={fractions.map(v => [v, pct(v)])}
            />
          </div>
          <div className="compress-net">
            <div>
              <Network active progress={1} route={teacher.route} />
              <b>{teacher.params}B</b>
            </div>
            <ArrowRight />
            <div>
              <Network key={ratio} active={available} progress={ratio} route={student.route} />
              <b>{student.params}B</b>
            </div>
          </div>
          <div className="grid2">
            <label className="field">
              {tr('学生模型', 'Student')}
              <input
                value={name}
                maxLength={22}
                onChange={e => setName(e.target.value)}
                placeholder={'FC-' + String(student.id).padStart(2, '0')}
              />
            </label>
            <Pick
              label={tr('并行策略', 'Parallelism')}
              value={parallel}
              onChange={setParallel}
              options={(['dp', 'shard', 'zero'] as const).map(v => [v, modes[v]])}
            />
          </div>
          {children}
          <Hint>
            {tr(
              '教师生成样本，学生单独上线。保留原语料记录，不能连续蒸馏。',
              'Teacher samples train a separate student. Source records carry over. A student cannot become a teacher.',
            )}
          </Hint>
        </section>
        <aside className="summary stack tight">
          <h3>
            {tr('能力与吞吐', 'Scores & throughput')}
            <small>
              {teacher.name} → {student.name}
            </small>
          </h3>
          {available && (
            <>
              <Radar model={student} other={teacher} key={ratio + '-' + id} />
              <div className="radar-key">
                <b>{tr('学生', 'Student')}</b>
                <span>{tr('教师', 'Teacher')}</span>
              </div>
            </>
          )}
          <div>
            <Line label={tr('语料来源', 'Original source')}>{sourceName(teacher)}</Line>
            <Line label={tr('综合能力', 'Overall')}>
              {teacher.quality} → {student.quality}
            </Line>
            <Line label={tr('推理容量 · 词元/秒', 'Peak tokens/s')}>
              {before.ok ? short(before.tps) : '—'} → {after.ok ? short(after.tps) : '—'}
            </Line>
            <Line label={tr('单颗显存', 'Training memory / chip')}>{decimal(status.e.vram, 2)} GB</Line>
            <Line label={tr('预计工期', 'Quarters needed')}>{status.e.ok ? status.left : '—'}</Line>
            <Line label={tr('季末现金', 'Closing cash')}>{status.e.ok ? yuan(forecast.cashEnd) : '—'}</Line>
            <Line label={tr('样本与评测费', 'Data & evaluation')} tone="total">
              {yuan(job.cost)}
            </Line>
          </div>
          {status.e.ok && s.turn + status.left > FINAL_TURN + 1 && (
            <Hint warn>{tr('终局前无法完工', 'Misses the deadline')}</Hint>
          )}
          <div className="bottom stack tight">
            <Command
              game={s}
              reason={error}
              testid="start-distill"
              onClick={() => dispatch({ type: 'distill', parent: teacher.id, ratio, parallel, name })}
            >
              {tr('启动蒸馏', 'Start distillation')}
            </Command>
            <Link onClick={() => open('fleet')}>{tr('配置芯片', 'Configure chips')}</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
