import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MapView, type MapTap, type Tone } from '../../components/map/MapView'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { itemById, type Pack } from '../../domain/pack'
import type { Prompt, Question } from '../../domain/questions'
import { ItemFacts } from './ItemFacts'
import type { Answer } from './useSession'
import s from './Session.module.css'

interface Props {
  pack: Pack
  question: Question
  answer: Answer | null
  onAnswer: (id: string | null, correct?: boolean) => void
  onContinue: () => void
  retry?: boolean
}

export function QuestionView({ pack, question, answer, onAnswer, onContinue, retry }: Props) {
  const { t } = useTranslation()
  const answerItemId = question.type === 'choice' ? question.answerItemId : question.itemId
  const answerItem = itemById(pack, answerItemId)
  const [tapped, setTapped] = useState<string | null>(null)

  // The wrong gemeente the user picked or tapped, if any.
  const wrongItem =
    answer && !answer.correct && answer.id && answer.id !== answerItemId && pack.items.some((i) => i.id === answer.id) ? answer.id : null

  // The map shows the question's item when that is the point of the question, and always after answering.
  const showMap =
    Boolean(pack.map) &&
    (question.type === 'mapTap' ||
      answer !== null ||
      (question.type === 'choice' && (question.prompt.kind === 'highlight' || question.prompt.kind === 'attribute')))

  const tone = (id: string): Tone => {
    if (question.type === 'mapTap') {
      if (!answer) return 'default'
      if (id === answerItemId) return 'good'
      if (id === tapped) return 'bad'
      return 'default'
    }
    if (id === answerItemId) return answer ? (answer.correct ? 'good' : 'highlight') : 'highlight'
    // A wrong choice is shown too, so you see the difference.
    if (answer && !answer.correct && id === answer.id) return 'bad'
    return 'default'
  }

  function onTap(tap: MapTap) {
    if (answer || question.type !== 'mapTap') return
    // Hitting it exactly, or within a finger's width of a small gemeente, counts.
    const correct = tap.id === question.itemId || tap.nearby.includes(question.itemId)
    setTapped(tap.id)
    onAnswer(tap.id, correct)
  }

  return (
    <div className={s.layout}>
      <div className={showMap ? s.prompt : `${s.prompt} ${s.promptOnly}`}>
        {retry && <span className={s.tag}>{t('session.retryTag')}</span>}
        <PromptText pack={pack} question={question} />
      </div>

      {showMap && pack.map && (
        <div className={s.mapArea} style={{ aspectRatio: `${pack.map.width} / ${pack.map.height}` }}>
          <MapView
            map={pack.map}
            items={pack.items}
            tone={tone}
            ring={question.type === 'mapTap' && !answer ? null : answerItemId}
            labels={answer ? [answerItemId, ...(wrongItem ? [wrongItem] : [])] : 'none'}
            onTap={question.type === 'mapTap' ? onTap : undefined}
            ariaLabel={question.type === 'mapTap' ? t('session.tapMapLabel') : t('session.mapLabel')}
          />
        </div>
      )}

      <div className={s.bottom}>
        {answer ? (
          <Feedback
            correct={answer.correct}
            name={answerItem.name}
            question={question}
            chosenLabel={chosenLabel(question, answer.id, pack)}
            onContinue={onContinue}
          >
            <ItemFacts pack={pack} item={answerItem} compact />
          </Feedback>
        ) : question.type === 'choice' ? (
          <div className={`${s.options} ${question.options.length === 3 ? s.three : ''}`}>
            {question.options.map((o, i) => (
              <button key={o.id} type="button" className={s.option} onClick={() => onAnswer(o.id)}>
                <span className={s.key} aria-hidden="true">
                  {i + 1}
                </span>
                {o.label}
              </button>
            ))}
          </div>
        ) : (
          <Button variant="ghost" block onClick={() => onAnswer(null, false)}>
            {t('session.dontKnow')}
          </Button>
        )}
        {answer && question.type === 'choice' && <AnsweredOptions question={question} answer={answer} />}
      </div>
    </div>
  )
}

function chosenLabel(question: Question, id: string | null, pack: Pack): string | null {
  if (!id) return null
  if (question.type === 'choice') return question.options.find((o) => o.id === id)?.label ?? null
  return pack.items.find((i) => i.id === id)?.name ?? null
}

function PromptText({ pack, question }: { pack: Pack; question: Question }) {
  const { t } = useTranslation()
  if (question.type === 'mapTap')
    return (
      <>
        <p className={s.ask}>{t('session.askTap')}</p>
        <h2 className={s.bigName}>{question.itemName}</h2>
      </>
    )
  const p: Prompt = question.prompt
  switch (p.kind) {
    case 'highlight':
      return <h2 className={s.question}>{t('session.askHighlight', { noun: pack.itemNoun.one })}</h2>
    case 'attribute':
      return <h2 className={s.question}>{t('session.askAttribute', { attribute: p.attributeLabel, name: p.itemName })}</h2>
    case 'fact':
      return (
        <>
          <p className={s.ask}>{t('session.askFact', { noun: pack.itemNoun.one })}</p>
          <blockquote className={s.fact}>{p.text}</blockquote>
        </>
      )
    case 'part':
      return (
        <>
          <p className={s.ask}>{t('session.askPart', { noun: pack.itemNoun.one, parts: p.partsLabel })}</p>
          <h2 className={s.bigName}>{p.part}</h2>
        </>
      )
  }
}

function Feedback({
  correct,
  name,
  question,
  chosenLabel,
  onContinue,
  children,
}: {
  correct: boolean
  name: string
  question: Question
  chosenLabel: string | null
  onContinue: () => void
  children: React.ReactNode
}) {
  const { t } = useTranslation()
  const answerText = question.type === 'choice' ? (question.options.find((o) => o.id === question.correctId)?.label ?? name) : name
  return (
    <div className={`${s.feedback} ${correct ? s.good : s.bad}`} role="status" aria-live="polite">
      <div className={s.verdict}>
        <Icon name={correct ? 'check' : 'x'} size={22} />
        <strong>{correct ? t('session.correct') : t('session.wrong', { answer: answerText })}</strong>
      </div>
      {!correct && chosenLabel && <p className={s.chosen}>{t('session.youChose', { choice: chosenLabel })}</p>}
      <div className={s.feedbackFacts}>
        <p className={s.feedbackName}>{name}</p>
        {children}
      </div>
      <Button block onClick={onContinue} autoFocus>
        {t('session.continue')}
      </Button>
    </div>
  )
}

/** After answering, the options stay visible (small) with the right one marked. */
function AnsweredOptions({ question, answer }: { question: Extract<Question, { type: 'choice' }>; answer: Answer }) {
  return (
    <ul className={s.answered} aria-hidden="true">
      {question.options.map((o) => (
        <li key={o.id} className={o.id === question.correctId ? s.isRight : o.id === answer.id ? s.isWrong : ''}>
          {o.label}
        </li>
      ))}
    </ul>
  )
}
