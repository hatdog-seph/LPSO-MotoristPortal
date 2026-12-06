import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarClock } from 'lucide-react';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// "Dec 9, 2026, 1:46 PM" in Philippine time
const fmtDeadline = (d) =>
  d.toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

// Highlighted reminder of the 3-day online payment window. Turns red on the
// last day. Hidden once the citation is settled.
export default function DeadlineNotice({ citation }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  if (!citation || citation.status === 'Settled') return null;

  const days = citation.lockDays || 3;
  const deadline = citation.deadline ? new Date(citation.deadline) : null;
  const msLeft = deadline ? deadline.getTime() - now : null;
  if (msLeft !== null && msLeft <= 0) return null; // the server locks the account at this point

  const lastDay = msLeft !== null && msLeft < DAY;
  let left = null;
  if (msLeft !== null) {
    if (lastDay) {
      const h = Math.max(1, Math.ceil(msLeft / HOUR));
      left = h === 1 ? 'Less than 1 hour left' : `${h} hours left`;
    } else {
      const d = Math.ceil(msLeft / DAY);
      left = `${d} day${d === 1 ? '' : 's'} left`;
    }
  }

  return (
    <section className={`deadline-notice${lastDay ? ' urgent' : ''}`} aria-labelledby="deadline-notice-title">
      <div className="dn-icon">{lastDay ? <AlertTriangle size={22} /> : <CalendarClock size={22} />}</div>
      <div className="dn-body">
        <h2 id="deadline-notice-title">{lastDay ? 'Last day to pay online' : `${days}-day payment notice`}</h2>
        <p>
          {lastDay ? (
            <>Your {days}-day payment period ends <b>today</b>. Pay now using the QR code. </>
          ) : (
            <>Please pay your fine online within <b>{days} days</b> of receiving your ticket. </>
          )}
          After the deadline, this account will be <b>locked</b> and you can only pay at the LPSO office.
        </p>
      </div>
      {deadline && (
        <div className="dn-side">
          <span className="dn-left">{left}</span>
          <span className="dn-date">
            Deadline: <b>{fmtDeadline(deadline)}</b>
          </span>
        </div>
      )}
    </section>
  );
}
