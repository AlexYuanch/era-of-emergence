import { useEffect, useState } from 'react'
import { Award } from 'lucide-react'
import type { Session } from '../../game/save'
import { recordCareer } from '../../competition/vault'
import { tr } from '../../i18n'
import './observer.css'

export default function Observer({ session, panel }: { session: Session; panel: string | null }) {
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const unlocked = recordCareer(session)
    if (unlocked.length)
      setNotice(unlocked[0].name + (unlocked.length > 1 ? ' +' + (unlocked.length - 1) : ''))
  }, [session.game.ledger])
  useEffect(() => {
    if (panel || !notice) return
    const t = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(t)
  }, [notice, panel])
  if (panel || !notice) return null
  return (
    <button className="eo-unlock" onClick={() => setNotice('')} aria-live="polite">
      <Award size={32} />
      <span>
        {tr('成就解锁', 'Unlocked')}
        <b>{notice}</b>
      </span>
    </button>
  )
}
