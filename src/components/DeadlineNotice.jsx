import { useEffect, useState } from 'react';
import { Clock3 } from 'lucide-react';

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

// Plain reminder of the 3-day online payment window, in the same style as the
// portal's other notes. Red on the last day; hidden once settled.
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
  let left = '';
  if (msLeft !== null) {
    if (lastDay) {
      const h = Math.max(1, Math.ceil(msLeft / HOUR));
      left = h === 1 ? 'less than 1 hour left' : `${h} hours left`;
    } else {
      const d = Math.ceil(msLeft / DAY);
      left = `${d} day${d === 1 ? '' : 's'} left`;
    }
  }

  return (
    <div className={`deadline-notice${lastDay ? ' urgent' : ''}`} role="note">
      <Clock3 size={16} />
      <p>
        <b>{lastDay ? 'Last day to pay online.' : `Pay within ${days} days.`}</b>{' '}
        {deadline ? (
          <>Deadline: <b>{fmtDeadline(deadline)}</b> ({left}). </>
        ) : (
          <>You have {days} days from receiving your ticket to pay online. </>
        )}
        After this, your account will be locked and you can only pay at the LPSO office.
      </p>
    </div>
  );
}
