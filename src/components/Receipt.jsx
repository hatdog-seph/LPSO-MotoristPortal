import { Printer, X, CheckCircle2 } from 'lucide-react';
import lpsoLogo from '../data/images/lpso_logo.png';

const peso = (n) => `₱${Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function formatPaid(value) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-PH', {
    year: 'numeric', month: 'long', day: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

export default function Receipt({ citation, onClose }) {
  const p = citation.payment;
  if (!p) return null;

  return (
    <div className="modal-backdrop receipt-backdrop">
      <div className="receipt-wrap">
        <div className="receipt-actions no-print">
          <button className="primary" onClick={() => window.print()}>
            <Printer size={16} /> Print / Save as PDF
          </button>
          <button className="secondary" onClick={onClose}>
            <X size={16} /> Close
          </button>
        </div>

        <div className="receipt-paper receipt-print">
          <div className="receipt-head">
            <img src={lpsoLogo} alt="LPSO logo" />
            <div>
              <div className="receipt-org">Libmanan Public Safety Office</div>
              <h2>Payment Receipt</h2>
            </div>
          </div>

          <div className="receipt-paid">
            <CheckCircle2 size={20} /> PAID
          </div>

          <div className="receipt-amount">
            <span>Amount paid</span>
            <strong>{peso(p.amount || citation.total)}</strong>
          </div>

          <dl className="receipt-grid">
            <div><dt>Receipt no.</dt><dd>{p.receiptNo}</dd></div>
            <div><dt>Date and time paid</dt><dd>{formatPaid(p.paidAt)}</dd></div>
            <div><dt>Citation ticket no.</dt><dd>{citation.ticket}</dd></div>
            <div><dt>Payment method</dt><dd>{p.method}</dd></div>
            <div><dt>Motorist</dt><dd>{citation.motorist}</dd></div>
            <div><dt>Vehicle</dt><dd>{citation.vehicle}</dd></div>
            {p.reference && <div className="wide"><dt>{p.method === 'Cash (Office)' ? 'Official receipt (OR) no.' : 'Payment reference'}</dt><dd className="mono">{p.reference}</dd></div>}
          </dl>

          <table className="receipt-table">
            <thead>
              <tr><th>Violation</th><th className="r">Fine</th></tr>
            </thead>
            <tbody>
              {citation.violations.map((v, i) => (
                <tr key={`${v.code}-${i}`}>
                  <td><b>{v.code}</b><br />{v.title}</td>
                  <td className="r">{peso(v.fine)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              {citation.fee > 0 && (
                <tr>
                  <td style={{ fontWeight: 500, color: '#64748B' }}>Processing fee ({citation.feeRate}%)</td>
                  <td className="r" style={{ fontWeight: 500, color: '#64748B' }}>{peso(citation.fee)}</td>
                </tr>
              )}
              <tr><td>Total paid</td><td className="r">{peso(p.amount || citation.total)}</td></tr>
            </tfoot>
          </table>

          <p className="receipt-note">
            This receipt was generated automatically after the payment was confirmed. Keep it as proof of payment.
            Questions about this payment can be raised at the LPSO office with the receipt number above.
          </p>
        </div>
      </div>
    </div>
  );
}
