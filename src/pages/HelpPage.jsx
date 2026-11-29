import { HelpCircle, QrCode, ShieldAlert, ShieldCheck } from 'lucide-react';
import PageHead from '../components/PageHead';

export default function HelpPage() {
  return (
    <>
      <PageHead eyebrow="HELP & INFORMATION" title="Need assistance?" desc="Guidance on using the Motorist Portal." />

      <div className="help-grid">
        <section className="card">
          <HelpCircle className="help-big" />
          <h2>About your access</h2>
          <p>
            Your citation is accessed through the QR code printed on your e-ticket, or by signing
            in with your ticket number and portal password. The portal only shows the single
            citation record linked to your ticket, for your privacy and security.
          </p>
        </section>

        <section className="card">
          <QrCode className="help-big" />
          <h2>How to pay</h2>
          <p>
            Go to <b>Payment</b> and select <b>Pay with QR Ph</b>. A QR code is generated for the
            exact amount due. Scan it with any QR Ph-enabled banking or e-wallet app, such as GCash
            or Maya, to complete your payment.
          </p>
        </section>

        <section className="card">
          <h3>Payment verification</h3>
          <p>
            Verification is automatic. Once your QR Ph payment is completed, it is confirmed with
            the LPSO directly. There is no reference number to submit. Your citation is updated to
            <b>Settled</b> once the payment is confirmed, usually within a few seconds.
          </p>
          <div className="faq">
            <b>What if my citation still shows Pending right after paying?</b>
            <span>
              Confirmation can take a few seconds. Reopen the Payment page to see the latest
              status. No further action is needed.
            </span>
          </div>
        </section>

        <section className="card">
          <ShieldCheck className="help-big" />
          <h2>Trouble scanning the QR code?</h2>
          <p>
            Increase your screen brightness and avoid glare. Hold your phone steady about 15 to 20 cm
            from the code and keep the whole code inside the camera frame. If scanning still does
            not work, use the "Upload QR" option in your e-wallet app with a screenshot of the code.
          </p>
        </section>

        <section className="card">
          <ShieldAlert className="help-big" />
          <h2>Concern about the issuing enforcer?</h2>
          <p>
            If you have a concern about how a citation was issued, such as unprofessional conduct
            or incorrect citation details, use <b>Report Enforcer</b> in the menu to submit it to
            the LPSO for review.
          </p>
        </section>
      </div>
    </>
  );
}