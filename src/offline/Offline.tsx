import { ArrowLeft, Check, Download, Smartphone } from 'lucide-react'
import { Heading, Issue } from '../app/ui'
import type { OfflineState } from './useOffline'

export function Offline({ offline }: { offline: OfflineState }) {
  const { download, online } = offline
  return <div className="reading-column">
    <a href="#/" className="back-link"><ArrowLeft size={17} aria-hidden="true" /> Dashboard</a>
    <Heading title="Offline access">Keep learning when you’re away from a connection.</Heading>
    <section className="card info-card download-card" aria-labelledby="download-title">
      <div className="card-heading">
        <span className="tile-icon"><Download size={20} aria-hidden="true" /></span>
        <div><h2 id="download-title">Download the learning app</h2>
          <p>Includes all six lessons, the Business Mentor demo and the T-shirt simulation.</p></div>
      </div>
      {download === 'ready' ? <p className="status-line success" role="status">
        <Check size={19} aria-hidden="true" /> Learn, Business Mentor and Simulate are available offline.
      </p> : <>
        {download === 'unsupported' && <p>Offline download is available in the production preview on a supported browser.</p>}
        {download === 'checking' && <p role="status">Checking offline availability…</p>}
        {download === 'error' && <Issue>The offline download could not be verified. Check your connection and try again.</Issue>}
        {download !== 'unsupported' && <button type="button" className="button button-primary"
          disabled={!online || download === 'downloading' || download === 'checking'} onClick={() => void offline.downloadAll()}>
          <Download size={17} aria-hidden="true" />
          {download === 'downloading' ? 'Downloading…' : download === 'error' ? 'Retry download' : 'Download for offline use'}
        </button>}
        {!online && <p role="status">Reconnect to download the core experience.</p>}
      </>}
    </section>
    <section className="card info-card download-card" aria-labelledby="install-title">
      <div className="card-heading">
        <span className="tile-icon"><Smartphone size={20} aria-hidden="true" /></span>
        <div><h2 id="install-title">Add to your home screen</h2><p>Open Venture Lab directly from your device.</p></div>
      </div>
      <ul className="install-list">
        <li><strong>iPhone or iPad</strong> · Open in Safari and select Share, then Add to Home Screen.</li>
        <li><strong>Android</strong> · Open Chrome’s menu and select Add to Home screen or Install app.</li>
      </ul>
      <p className="muted">Your progress stays in this browser on this device. Clearing browser storage can remove saved work and the offline download.</p>
    </section>
  </div>
}
