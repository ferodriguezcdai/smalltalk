import { useCallback, useEffect, useRef, useState } from 'react'
import { TOPICS } from './data.js'

const PREP_SECONDS = 20
const RECORD_SECONDS = 45
const WARNING_SECONDS = 10
const PROCESSING_SECONDS = 3
const MAX_IMPROVEMENTS = 3
// Stop is held back briefly so the button is not the first thing the eye lands
// on when the recording view opens.
const STOP_DELAY_SECONDS = 1

// A ?speed= multiplier keeps the timed states watchable when recording a
// walkthrough. Real sessions run at 1x.
const SPEED = (() => {
  const raw = Number(new URLSearchParams(window.location.search).get('speed'))
  return Number.isFinite(raw) && raw > 0 ? raw : 1
})()

function formatTime(seconds) {
  const whole = Math.max(0, Math.ceil(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

function useCountdown(total, active, onComplete) {
  const [remaining, setRemaining] = useState(total)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (!active) {
      setRemaining(total)
      return
    }
    const start = performance.now()
    let frame = requestAnimationFrame(function tick() {
      const elapsed = ((performance.now() - start) / 1000) * SPEED
      const left = Math.max(0, total - elapsed)
      setRemaining(left)
      if (left <= 0) {
        onCompleteRef.current?.()
        return
      }
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [active, total])

  return remaining
}

function Ring({ progress, label, caption, tone = 'green' }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  return (
    <div className={`ring ring--${tone}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="ring__track" cx="60" cy="60" r={radius} />
        <circle
          className="ring__value"
          cx="60"
          cy="60"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </svg>
      <div className="ring__inner">
        <span className="ring__label">{label}</span>
        {caption && <span className="ring__caption">{caption}</span>}
      </div>
    </div>
  )
}

function StatusBar({ tone }) {
  return (
    <div className={`statusbar statusbar--${tone}`} aria-hidden="true">
      <span className="statusbar__time">9:41</span>
      <span className="statusbar__icons">
        <i className="bar bar--1" />
        <i className="bar bar--2" />
        <i className="bar bar--3" />
        <i className="bar bar--4" />
        <i className="battery" />
      </span>
    </div>
  )
}

function Home({ onStart }) {
  return (
    <section className="screen screen--light screen--center" data-screen="home">
      <div className="home">
        <p className="wordmark">SmallTalk</p>
        <h1 className="home__headline">Practise Australian English small talk.</h1>
        <p className="home__sub">Speak for 45 seconds. Get kind, useful feedback.</p>
      </div>
      <footer className="screen__footer">
        <button type="button" className="btn btn--primary" onClick={onStart}>
          Start practice
        </button>
        <p className="fineprint">Prototype</p>
      </footer>
    </section>
  )
}

function Prompt({ topic, onReady, onNewTopic }) {
  const remaining = useCountdown(PREP_SECONDS, true, onReady)
  return (
    <section className="screen screen--light" data-screen="prompt">
      <p className="eyebrow">
        {topic.category} <span aria-hidden="true">·</span> {topic.difficulty}
      </p>
      <h1 className="question">{topic.question}</h1>
      <div className="screen__middle">
        <Ring
          progress={remaining / PREP_SECONDS}
          label={formatTime(remaining)}
          caption="prep"
        />
      </div>
      <footer className="screen__footer">
        <button type="button" className="btn btn--primary" onClick={onReady}>
          I&rsquo;m ready
        </button>
        <button type="button" className="btn btn--link" onClick={onNewTopic}>
          New topic
        </button>
      </footer>
    </section>
  )
}

function Recording({ topic, onFinish }) {
  const remaining = useCountdown(RECORD_SECONDS, true, onFinish)
  const ending = remaining <= WARNING_SECONDS
  const canStop = RECORD_SECONDS - remaining >= STOP_DELAY_SECONDS
  return (
    <section
      className={`screen screen--dark${ending ? ' is-ending' : ''}`}
      data-screen="recording"
    >
      <div className="pill">
        <span className="pill__dot" />
        Recording
      </div>
      <p className="recording__prompt">{topic.question}</p>
      <div className="screen__middle recording__middle">
        <p className="countdown">{formatTime(remaining)}</p>
        <div className="mic" aria-hidden="true">
          <span className="mic__pulse mic__pulse--outer" />
          <span className="mic__pulse mic__pulse--inner" />
          <span className="mic__disc">
            <svg viewBox="0 0 24 24">
              <path d="M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3Z" />
              <path
                d="M6 11.5a6 6 0 0 0 12 0M12 17.5V21M9 21h6"
                fill="none"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </div>
        <p className="recording__hint">
          {ending ? 'Wrapping up soon' : 'Keep going, no need to be perfect'}
        </p>
      </div>
      <footer className="screen__footer">
        <button
          type="button"
          className={`btn btn--ghost${canStop ? '' : ' is-waiting'}`}
          onClick={onFinish}
          disabled={!canStop}
        >
          Stop
        </button>
      </footer>
    </section>
  )
}

const PROCESSING_LINES = [
  'Finding one or two things that worked',
  'Checking phrasing against Australian English',
]

function Processing({ onDone }) {
  const remaining = useCountdown(PROCESSING_SECONDS, true, onDone)
  const line = remaining < PROCESSING_SECONDS / 2 ? PROCESSING_LINES[1] : PROCESSING_LINES[0]
  return (
    <section className="screen screen--dark screen--center" data-screen="processing">
      <div className="waiting" aria-hidden="true">
        <span className="waiting__ring waiting__ring--1" />
        <span className="waiting__ring waiting__ring--2" />
        <span className="waiting__ring waiting__ring--3" />
      </div>
      <p className="waiting__title" role="status">
        Listening back&hellip;
      </p>
      <p className="waiting__sub">{line}</p>
    </section>
  )
}

function Feedback({ topic, onTryAgain, onNewTopic }) {
  const { strengths, improvements, vocabulary, modelAnswer } = topic.feedback
  return (
    <section className="screen screen--light screen--scroll" data-screen="feedback">
      <div className="feedback">
        <h2 className="section-title">What you did well</h2>
        {strengths.map((item) => (
          <p key={item} className="card card--strength">
            {item}
          </p>
        ))}

        <h2 className="section-title">Improve this</h2>
        {improvements.slice(0, MAX_IMPROVEMENTS).map((item) => (
          <div key={item.said} className="card card--improve">
            <p className="card__label">You said</p>
            <p className="card__said">{item.said}</p>
            <p className="card__label card__label--good">More natural</p>
            <p className="card__natural">{item.natural}</p>
          </div>
        ))}

        <h2 className="section-title">Useful vocabulary</h2>
        <ul className="chips">
          {vocabulary.map((word) => (
            <li key={word} className="chip">
              {word}
            </li>
          ))}
        </ul>

        <h2 className="section-title">A more natural answer</h2>
        <p className="card card--model">{modelAnswer}</p>
      </div>
      <footer className="screen__footer screen__footer--row">
        <button type="button" className="btn btn--primary" onClick={onTryAgain}>
          Try again
        </button>
        <button type="button" className="btn btn--outline" onClick={onNewTopic}>
          New topic
        </button>
      </footer>
    </section>
  )
}

export default function App() {
  const [phase, setPhase] = useState('home')
  const [topicIndex, setTopicIndex] = useState(0)
  const topic = TOPICS[topicIndex]

  const nextTopic = useCallback(() => {
    setTopicIndex((current) => (current + 1) % TOPICS.length)
  }, [])

  const dark = phase === 'recording' || phase === 'processing'

  useEffect(() => {
    document.body.dataset.tone = dark ? 'dark' : 'light'
  }, [dark])

  return (
    <main className="stage">
      <div className={`device${dark ? ' device--dark' : ''}`}>
        <StatusBar tone={dark ? 'dark' : 'light'} />
        {phase === 'home' && <Home onStart={() => setPhase('prompt')} />}
        {phase === 'prompt' && (
          <Prompt
            key={topic.id}
            topic={topic}
            onReady={() => setPhase('recording')}
            onNewTopic={nextTopic}
          />
        )}
        {phase === 'recording' && (
          <Recording topic={topic} onFinish={() => setPhase('processing')} />
        )}
        {phase === 'processing' && <Processing onDone={() => setPhase('feedback')} />}
        {phase === 'feedback' && (
          <Feedback
            topic={topic}
            onTryAgain={() => setPhase('recording')}
            onNewTopic={() => {
              nextTopic()
              setPhase('prompt')
            }}
          />
        )}
      </div>
    </main>
  )
}
