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

// Slower than Karen's natural pace so learners can follow, without the drag
// that creeps in below about 0.7.
const SPEECH_RATE = 0.8

// Voices are installed per device, so this is a preference order rather than a
// guarantee. Australian first, then British, which is nearer the target accent
// than American.
const PREFERRED_VOICE = 'Karen'

function pickVoice(synth) {
  const voices = synth.getVoices()
  return (
    voices.find((item) => item.name === PREFERRED_VOICE && item.lang === 'en-AU') ||
    voices.find((item) => item.lang?.startsWith('en-AU')) ||
    voices.find((item) => item.lang?.startsWith('en-GB')) ||
    voices.find((item) => item.lang?.startsWith('en'))
  )
}

// Chrome garbage-collects the utterance if nothing holds it, which cuts
// speech off immediately.
let currentUtterance

function speak(text) {
  const synth = window.speechSynthesis
  if (!synth || !text) return
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'en-AU'
  utterance.rate = SPEECH_RATE
  const voice = pickVoice(synth)
  if (voice) utterance.voice = voice
  currentUtterance = utterance
  synth.speak(utterance)
}

function stopSpeaking() {
  currentUtterance = undefined
  window.speechSynthesis?.cancel()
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

function Ring({ progress, label, caption, tone = 'accent' }) {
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
        <span className="home__icon" aria-hidden="true">
          <svg viewBox="0 0 48 48">
            <path
              className="home__bubble"
              d="M10 9.5h28a5.5 5.5 0 0 1 5.5 5.5v15a5.5 5.5 0 0 1-5.5 5.5H22.6L13 41.2V35.5H10A5.5 5.5 0 0 1 4.5 30V15A5.5 5.5 0 0 1 10 9.5Z"
            />
            <circle className="home__dot" cx="17" cy="22.5" r="2.6" />
            <circle className="home__dot" cx="24" cy="22.5" r="2.6" />
            <circle className="home__dot" cx="31" cy="22.5" r="2.6" />
          </svg>
        </span>
        <p className="wordmark">SmallTalk</p>
        <h1 className="home__headline">Practise Everyday English</h1>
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

function Prompt({ topic, muted, onToggleMute, onReady, onNewTopic }) {
  const remaining = useCountdown(PREP_SECONDS, true, onReady)
  return (
    <section className="screen screen--light" data-screen="prompt">
      <div className="prompt__top">
        <p className="eyebrow">
          {topic.category} <span aria-hidden="true">·</span> {topic.difficulty}
        </p>
        <button
          type="button"
          className={`iconbtn${muted ? ' iconbtn--muted' : ''}`}
          onClick={() => {
            if (muted) speak(topic.question)
            else stopSpeaking()
            onToggleMute()
          }}
          aria-pressed={muted}
          aria-label={muted ? 'Turn the question voice on' : 'Turn the question voice off'}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12.5 4.2 7.8 8.4H5a1 1 0 0 0-1 1v5.2a1 1 0 0 0 1 1h2.8l4.7 4.2V4.2Z" />
            {muted ? (
              <path
                d="M16.4 9.6 21 14.2m0-4.6-4.6 4.6"
                fill="none"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M16 9a4.2 4.2 0 0 1 0 6m2.6-8.6a7.6 7.6 0 0 1 0 11.2"
                fill="none"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </div>
      <h1 className="question">{topic.question}</h1>
      <div className="screen__middle">
        <Ring
          progress={remaining / PREP_SECONDS}
          label={formatTime(remaining)}
          caption="prep"
        />
      </div>
      <footer className="screen__footer">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            stopSpeaking()
            onReady()
          }}
        >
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
    <section className="screen screen--feedback screen--scroll" data-screen="feedback">
      <div className="feedback">
        <header className="listing">
          <p className="listing__badge">Feedback</p>
          <p className="listing__meta">
            {topic.category} <span aria-hidden="true">·</span> {topic.difficulty}
          </p>
          <h1 className="listing__title">{topic.question}</h1>
        </header>

        <section className="listing-card">
          <h2 className="listing-card__title">What you did well</h2>
          <ul className="listing-card__list">
            {strengths.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <h2 className="listing-heading">Improve this</h2>
        {improvements.slice(0, MAX_IMPROVEMENTS).map((item) => (
          <article key={item.said} className="listing-card">
            <p className="card__label">You said</p>
            <p className="card__said">{item.said}</p>
            <p className="card__label card__label--good">More natural</p>
            <p className="card__natural">{item.natural}</p>
          </article>
        ))}

        <section className="listing-card">
          <h2 className="listing-card__title">Useful vocabulary</h2>
          <ul className="chips">
            {vocabulary.map((word) => (
              <li key={word} className="chip">
                {word}
              </li>
            ))}
          </ul>
        </section>

        <section className="listing-card listing-card--featured">
          <p className="listing__badge">Example</p>
          <h2 className="listing-card__title">A more natural answer</h2>
          <p className="listing-card__body">{modelAnswer}</p>
        </section>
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
  // Held here so muting survives moving between topics, which remounts Prompt.
  const [muted, setMuted] = useState(false)
  const topic = TOPICS[topicIndex]

  const nextIndex = (topicIndex + 1) % TOPICS.length

  const speakQuestion = useCallback(
    (question) => {
      if (!muted) speak(question)
    },
    [muted],
  )

  const nextTopic = useCallback(() => {
    setTopicIndex(nextIndex)
    speakQuestion(TOPICS[nextIndex].question)
  }, [nextIndex, speakQuestion])

  const toggleMute = useCallback(() => setMuted((current) => !current), [])

  const dark = phase === 'recording' || phase === 'processing'

  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) return undefined
    const load = () => synth.getVoices()
    load()
    synth.addEventListener('voiceschanged', load)
    return () => synth.removeEventListener('voiceschanged', load)
  }, [])

  useEffect(() => {
    document.body.dataset.tone = dark ? 'dark' : 'light'
  }, [dark])

  return (
    <main className="stage">
      <div className={`device${dark ? ' device--dark' : ''}`}>
        <StatusBar tone={dark ? 'dark' : 'light'} />
        {phase === 'home' && (
          <Home
            onStart={() => {
              speakQuestion(topic.question)
              setPhase('prompt')
            }}
          />
        )}
        {phase === 'prompt' && (
          <Prompt
            key={topic.id}
            topic={topic}
            muted={muted}
            onToggleMute={toggleMute}
            onReady={() => {
              stopSpeaking()
              setPhase('recording')
            }}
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
