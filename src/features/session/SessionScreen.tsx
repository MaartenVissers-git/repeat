import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { ButtonLink, IconButton, IconLink } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/Progress'
import { Screen } from '../../components/ui/Screen'
import { EmptyState, ErrorState, Loading } from '../../components/StateViews'
import type { Pack } from '../../domain/pack'
import { usePack, usePackCards } from '../packs/usePack'
import { IntroView } from './IntroView'
import { QuestionView } from './QuestionView'
import { SummaryView } from './SummaryView'
import { useSession, type SessionMode } from './useSession'
import s from './Session.module.css'

export function SessionScreen({ mode }: { mode: SessionMode }) {
  const { packId = '' } = useParams()
  const state = usePack(packId)
  const location = useLocation()
  const { t } = useTranslation()
  // A new session for every visit, and a different one per mode: back/forward between two
  // quizzes must not show the other quiz's state.
  if (state.status === 'ready') return <Session key={`${mode}:${location.key}`} mode={mode} pack={state.pack} />
  return (
    <Screen start={<IconLink to={`/onderwerp/${packId}`} icon="close" label={t('session.close')} />}>
      {state.status === 'loading' ? <Loading /> : <ErrorState error={state.error} onRetry={state.retry} />}
    </Screen>
  )
}

function Session({ mode, pack }: { mode: SessionMode; pack: Pack }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const cards = usePackCards(pack)
  const session = useSession(mode, pack, cards, params.get('extra') === '1')
  const back = `/onderwerp/${pack.id}`

  // Keyboard on a computer: 1-4 pick an option, Enter goes on.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Enter' && (session.answer || session.step?.type === 'intro')) {
        e.preventDefault()
        session.next()
      }
      const q = session.question
      if (q?.type === 'choice' && !session.answer && /^[1-9]$/.test(e.key)) {
        const option = q.options[Number(e.key) - 1]
        if (option) session.submit(option.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [session])

  const close = <IconButton icon="close" label={t('session.close')} onClick={() => navigate(back)} />

  if (session.steps.length === 0)
    return (
      <Screen start={close}>
        <EmptyState
          title={t('session.nothingTitle')}
          body={t('session.nothingBody')}
          action={
            <div className={s.emptyActions}>
              {pack.map && (
                <ButtonLink to={`${back}/kaartquiz`} icon="tap">
                  {t('topic.mapQuiz')}
                </ButtonLink>
              )}
              <ButtonLink to={`${back}/quiz`} variant="secondary" icon="quiz">
                {t('topic.quickQuiz')}
              </ButtonLink>
              <ButtonLink to={back} variant="ghost">
                {t('common.back')}
              </ButtonLink>
            </div>
          }
        />
      </Screen>
    )

  if (session.done)
    return (
      <Screen start={close}>
        <SummaryView pack={pack} results={session.results} backTo={back} />
      </Screen>
    )

  const progress = session.questionCount ? session.answeredCount / session.questionCount : 0
  return (
    <Screen
      fill
      start={close}
      title={<ProgressBar value={progress} label={t('session.progress')} />}
      end={
        <span className={s.count}>
          {session.answeredCount}/{session.questionCount}
        </span>
      }
    >
      {session.step?.type === 'intro' ? (
        <IntroView key={session.index} pack={pack} itemId={session.step.itemId} onContinue={session.next} />
      ) : session.question ? (
        <QuestionView
          key={session.index}
          pack={pack}
          question={session.question}
          answer={session.answer}
          onAnswer={session.submit}
          onContinue={session.next}
          retry={session.step?.type === 'question' && session.step.retry}
        />
      ) : null}
    </Screen>
  )
}
