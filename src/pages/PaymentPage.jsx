import { ArrowRight, CheckCircle2, FileText, QrCode, ReceiptText, ShieldCheck } from 'lucide-react';
import { useCitation } from '../context/CitationContext';
import PageHead from '../components/PageHead';
import StatusBadge from '../components/StatusBadge';
import Step from '../components/Step';

export default function PaymentPage({ submitted, setShowPay, onViewReceipt }) {
  const { citation } = useCitation();
  const isPaid = submitted === 'paid' || citation.status === 'Settled';
  return (
    <>
      <PageHead eyebrow="PAYMENT" title="Payment" desc="Pay your outstanding citation fine. Payments are confirmed automatically.">
        {isPaid ? (
          <span className="status verified">
            <CheckCircle2 size={14} /> Payment confirmed
          </span>
        ) : (
        <StatusBadge status={citation.status} />
            )}
      </PageHead>

      <div className="payment-layout">
        <section className="card pay-summary">
          <div className="muted">AMOUNT DUE</div>
          <div className="amount">₱{citation.total.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div className="pay-ticket">
            <ReceiptText size={17} /> {citation.ticket}
          </div>
          <div className="divider" />
          <div className="pay-line">
            <span>Violation fines</span>
            <b>₱{(citation.subtotal ?? citation.total).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
          </div>
          <div className="pay-line">
            <span>Processing fee{citation.fee > 0 ? ` (${citation.feeRate}%)` : ''}</span>
            <b>₱{(citation.fee || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b>
          </div>
          <div className="pay-total">
            <span>Total</span>
            <strong>₱{citation.total.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          </div>

          {isPaid ? (
            <>
            <div className="submitted verified">
              <CheckCircle2 size={22} />
              <div>
                <b>Payment confirmed</b>
                <p>Your QR Ph payment has been confirmed. Your citation is now marked Settled.</p>
              </div>
            </div>
            {citation.payment && (
              <button className="primary wide" style={{ marginTop: 14 }} onClick={onViewReceipt}>
                <FileText size={17} /> View receipt
              </button>
            )}
            </>
          ) : (
            <button className="primary wide" onClick={() => setShowPay(true)}>
              Pay with QR Ph <ArrowRight size={18} />
            </button>
          )}
        </section>

        <section className="card pay-info">
          <div className="pay-icon">
            <QrCode />
          </div>
          <h3>Pay using QR Ph</h3>
          <p>
            Pay instantly with QR Ph through your banking or e-wallet app (GCash, Maya, and others).
            Every payment is confirmed automatically. No manual review is required.
          </p>
          <div className="steps">
            <Step n="01" title="Scan & pay" text="Generate your official QR Ph code and scan it with your banking or e-wallet app." />
            <Step n="02" title="Automatic verification" text="Your payment is confirmed with the LPSO automatically. No further steps are needed." />
          </div>
        </section>
      </div>

      <div className="notice">
        <ShieldCheck size={19} />
        <div>
          <b>Important</b>
          <p>
            Payments made through this portal are confirmed automatically once the transaction
            is completed. Your citation is then updated to <strong>Settled</strong>.
          </p>
        </div>
      </div>
    </>
  );
}