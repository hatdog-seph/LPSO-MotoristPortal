import { ArrowRight, Car, Clock3, CreditCard, FileText, Info, MapPin, ReceiptText, ShieldCheck } from 'lucide-react';
import { useCitation } from '../context/CitationContext';
import PageHead from '../components/PageHead';
import StatusBadge from '../components/StatusBadge';
import Stat from '../components/Stat';
import InfoRow from '../components/InfoRow';
import DeadlineNotice from '../components/DeadlineNotice';

export default function Overview({ setPage, setShowPay }) {
  const { citation } = useCitation();
  return (
    <>
      <PageHead
        eyebrow="MOTORIST DASHBOARD"
        title={`Hello, ${citation.motorist}.`}
        desc="Here’s the current status of your traffic citation."
      >
        <StatusBadge status={citation.status} />
      </PageHead>

      <DeadlineNotice citation={citation} />

      <div className="stats">
        <Stat
          icon={<ReceiptText />}
          label="Citation total"
          value={`₱${citation.total.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          sub="Outstanding balance"
        />
        <Stat
          icon={<FileText />}
          label="Violations"
          value={citation.violations.length}
          sub="Recorded on this ticket"
        />
        <Stat
        icon={<Clock3 />}
        label="Status"
        value={citation.status}
        sub={citation.status === 'Settled' ? 'Payment confirmed' : 'Awaiting payment'}
        />
      </div>

      <section className="card citation-card">
        <div className="card-title">
          <div>
            <span className="muted">CITATION RECORD</span>
            <h2>{citation.ticket}</h2>
          </div>
          <StatusBadge status={citation.status} />
        </div>

        <div className="citation-grid">
          <InfoRow icon={<Car />} label="Vehicle" value={citation.vehicle} />
          <InfoRow icon={<FileText />} label="Issued" value={citation.issued} />
          <InfoRow icon={<MapPin />} label="Location" value={citation.location} />
          <InfoRow icon={<ShieldCheck />} label="Apprehending officer" value={citation.enforcer} />
        </div>

        <div className="violations">
          <div className="section-label">VIOLATIONS</div>
          {citation.violations.map((v) => (
            <div className="violation" key={v.code}>
              <div className="vi-code">{v.code}</div>
              <div className="vi-main">
                <b>{v.title}</b>
                <span>Municipal ordinance violation</span>
              </div>
              <strong>₱{v.fine.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            </div>
          ))}
        </div>

        {citation.fee > 0 && (
          <>
            <div className="total-row">
              <span>Fines subtotal</span>
              <strong>₱{(citation.subtotal ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            </div>
            <div className="total-row">
              <span>Processing fee ({citation.feeRate}%)</span>
              <strong>₱{citation.fee.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            </div>
          </>
        )}
        <div className="total-row">
          <span>Total amount due</span>
          <strong>₱{citation.total.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
        </div>

        <div className="card-actions">
          <button className="secondary" onClick={() => setPage('citation')}>
            Review full citation <ArrowRight size={17} />
          </button>
          <button className="primary" onClick={() => setPage('payment')}>
            Pay citation <CreditCard size={17} />
          </button>
        </div>
      </section>

      <div className="notice">
  <Info size={19} />
  <div>
    <b>How payment verification works</b>
    <p>
      When you pay through QR Ph, your payment is confirmed with the LPSO automatically.
      There is no reference number to submit. Your citation is updated to Settled once the
      payment is confirmed.
    </p>
  </div>
</div>
    </>
  );
}
