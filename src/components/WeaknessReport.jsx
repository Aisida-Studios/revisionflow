// src/components/WeaknessReport.jsx
// "Where you lose marks" on the Past Papers page (Pro). The figures come from utils/weaknessReport.js.
import './WeaknessReport.css'
import { useIsPro } from './ProGate'
import UpgradeNotice from './UpgradeNotice'
import { entitlementMessage } from '../utils/entitlementsCore'
import { buildWeaknessReport, SHOWN_TOPICS } from '../utils/weaknessReport'

const listed = (names) => (names.length > 6 ? `${names.slice(0, 6).join(', ')} and ${names.length - 6} more` : names.join(', '))

function Row({ name, percent, detail, quiet = false }) {
  return (
    <li className={quiet ? 'weak-row weak-row-quiet' : 'weak-row'}>
      <span className="weak-name">{name}</span>
      <span className={!quiet && percent < 50 ? 'weak-score weak-low' : 'weak-score'}>{percent}%</span>
      <span className="weak-bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
      <span className="weak-detail">{detail}</span>
    </li>
  )
}

function Subject({ group }) {
  const { label, attempts, withBreakdown, headlines, topics, sizes, untagged, thin } = group
  const shown = topics.slice(0, SHOWN_TOPICS)
  const more = topics.length - shown.length
  return (
    <div className="weak-subject">
      <h5 className="weak-subject-name">{label}</h5>
      <p className="weak-note">{`Based on ${withBreakdown} of ${attempts} paper${attempts === 1 ? '' : 's'} with a question breakdown.`}</p>
      {headlines.map((line) => <p key={line} className="weak-headline">{line}</p>)}
      {shown.length > 0 && (
        <>
          <h6 className="weak-heading">Topics</h6>
          <ul className="weak-list">
            {shown.map((t) => <Row key={t.name} name={t.name} percent={t.percent} detail={`lost ${t.lost} of ${t.marks} marks`} />)}
          </ul>
          {more > 0 && <p className="weak-note">{`${more} more topic${more === 1 ? '' : 's'} with lost marks.`}</p>}
        </>
      )}
      <h6 className="weak-heading">Question size</h6>
      <ul className="weak-list">
        {sizes.map((b) => (
          <Row key={b.id} name={b.label} percent={b.percent} quiet={!b.enough}
            detail={b.enough ? `${b.scored} of ${b.marks} marks` : `only ${b.questions} question${b.questions === 1 ? '' : 's'} so far`} />
        ))}
      </ul>
      {untagged.lost > 0 && <p className="weak-note">{`${untagged.lost} lost mark${untagged.lost === 1 ? ' is' : 's are'} on questions with no topic.`}</p>}
      {thin.length > 0 && <p className="weak-note">{`Not enough questions yet to judge: ${listed(thin)}.`}</p>}
    </div>
  )
}

export default function WeaknessReport({ attempts, profile }) {
  const { isPro } = useIsPro()
  const groups = isPro ? buildWeaknessReport(attempts, profile) : []
  const withData = groups.filter((g) => g.withBreakdown > 0)
  const without = groups.filter((g) => !g.withBreakdown).map((g) => g.label)
  return (
    <section className="card weak" aria-labelledby="weak-title">
      <h4 id="weak-title" className="weak-title">Where you lose marks</h4>
      <p className="weak-note">The topics and question sizes that cost you most, from the marks you enter question by question.</p>
      {!isPro && <UpgradeNotice compact message={entitlementMessage('PRO_REQUIRED', 'paperAnalysis')} />}
      {isPro && withData.length === 0 && <p className="weak-headline">To start, open the Attempts tab and use “Add questions” on a logged paper.</p>}
      {withData.map((g) => <Subject key={g.key} group={g} />)}
      {withData.length > 0 && without.length > 0 && <p className="weak-note weak-after">{`No question breakdown yet: ${without.join(', ')}.`}</p>}
    </section>
  )
}
