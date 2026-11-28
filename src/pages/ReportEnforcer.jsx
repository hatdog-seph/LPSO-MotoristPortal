import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, CheckCircle2, ImagePlus, Lock, Send, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useCitation } from '../context/CitationContext';
import PageHead from '../components/PageHead';
import InfoRow from '../components/InfoRow';

const CATEGORIES = [
  'Unprofessional behavior',
  'Incorrect citation information',
  'Request for clarification',
  'Suspected improper conduct',
  'Other',
];

const MAX_PHOTOS = 3;
const MAX_SIDE = 1600; // longest side after shrinking, in pixels
const MAX_BYTES = 1.8 * 1024 * 1024; // stays under the server's 2 MB limit
const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024; // refuse absurdly large picks before decoding

// Shrinks a photo on the motorist's phone before upload. Re-drawing it on a
// canvas also drops the hidden EXIF data (GPS location, device info).
async function shrinkPhoto(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();

  const toBlob = (q) => new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', q));
  let blob = await toBlob(0.82);
  if (blob && blob.size > MAX_BYTES) blob = await toBlob(0.6);
  if (!blob || blob.size > MAX_BYTES) throw new Error('too-large');
  return blob;
}

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

export default function ReportEnforcer() {
  const { citation, reportEnforcer } = useCitation();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [photos, setPhotos] = useState([]); // { id, blob, url }
  const [processing, setProcessing] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInput = useRef(null);

  // free the preview images when they're removed or the page closes
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const addPhotos = async (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = ''; // lets the same photo be picked again after removing it
    if (!picked.length) return;
    setPhotoError('');

    const room = MAX_PHOTOS - photos.length;
    if (picked.length > room) {
      setPhotoError(`You can attach up to ${MAX_PHOTOS} photos. Only the first ${room} ${room === 1 ? 'was' : 'were'} added.`);
    }

    setProcessing(true);
    const added = [];
    for (const file of picked.slice(0, room)) {
      if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
        setPhotoError('Only JPG, PNG or WebP photos can be attached.');
        continue;
      }
      if (file.size > MAX_ORIGINAL_BYTES) {
        setPhotoError('That photo is too large. Try a smaller one or a screenshot.');
        continue;
      }
      try {
        const blob = await shrinkPhoto(file);
        added.push({ id: `${Date.now()}-${Math.random()}`, blob, url: URL.createObjectURL(blob) });
      } catch {
        setPhotoError("One photo couldn't be read. Try taking it again or using a screenshot.");
      }
    }
    setPhotos((prev) => [...prev, ...added].slice(0, MAX_PHOTOS));
    setProcessing(false);
  };

  const removePhoto = (id) => {
    setPhotos((prev) => {
      const gone = prev.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return prev.filter((p) => p.id !== id);
    });
    setPhotoError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (description.trim().length < 10) {
      setError('Please provide a bit more detail (at least 10 characters).');
      return;
    }
    setError('');
    setSubmitting(true);
    let photoPayload = [];
    try {
      photoPayload = await Promise.all(
        photos.map(async (p) => ({ data: await blobToBase64(p.blob), type: 'image/jpeg' })),
      );
    } catch {
      setSubmitting(false);
      setError("Your photos couldn't be prepared. Remove them and try again.");
      return;
    }
    const result = await reportEnforcer({
      category,
      description: description.trim(),
      contact_info: contactInfo.trim(),
      photos: photoPayload,
    });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <>
        <PageHead
          eyebrow="REPORT ENFORCER"
          title="Report an Enforcer"
          desc="Reports are reviewed by authorized LPSO administrators."
        />
        <section className="card report-submitted">
          <CheckCircle2 size={40} />
          <h2>Report submitted</h2>
          <p>
            Thank you. Your report{photos.length ? ` and ${photos.length} evidence photo${photos.length === 1 ? '' : 's'}` : ''} ha{photos.length ? 've' : 's'} been
            sent to LPSO administrators for review. It's linked to citation <b>{citation.ticket}</b>, but not
            visible to anyone besides authorized reviewers.
          </p>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHead
        eyebrow="REPORT ENFORCER"
        title="Report an Enforcer"
        desc="Reports are reviewed by authorized LPSO administrators. This does not affect your citation or its status."
      />

      <section className="card report-form">
        <div className="section-label">CITATION CONTEXT</div>
        <div className="report-context">
          <InfoRow icon={<ShieldCheck />} label="Apprehending officer" value={citation.enforcer} />
          <InfoRow icon={<ShieldAlert />} label="Related ticket" value={citation.ticket} />
        </div>

        <form onSubmit={submit}>
          <label>
            Report category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>

          <label>
            Description
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened, as clearly and specifically as you can."
              rows={6}
            />
          </label>

          <div className="evidence-field">
            <div className="evidence-label">Evidence photos (optional)</div>
            <div className="evidence-hint">
              Up to {MAX_PHOTOS} photos · JPG, PNG or WebP · only LPSO administrators can see them
            </div>

            <div className="evidence-grid">
              {photos.map((p, i) => (
                <div className="evidence-thumb" key={p.id}>
                  <img src={p.url} alt={`Evidence photo ${i + 1}`} />
                  <button
                    type="button"
                    className="evidence-remove"
                    onClick={() => removePhoto(p.id)}
                    aria-label={`Remove photo ${i + 1}`}
                    disabled={submitting}
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}

              {photos.length < MAX_PHOTOS && (
                <button
                  type="button"
                  className="evidence-add"
                  onClick={() => fileInput.current?.click()}
                  disabled={processing || submitting}
                >
                  {processing ? <Camera size={22} className="evidence-pulse" /> : <ImagePlus size={22} />}
                  <span>{processing ? 'Preparing…' : 'Add photo'}</span>
                  <small>{photos.length} of {MAX_PHOTOS}</small>
                </button>
              )}
            </div>

            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={addPhotos}
            />

            {photoError && (
              <div className="form-error evidence-error">
                <AlertCircle size={16} />
                {photoError}
              </div>
            )}
            <div className="evidence-private">
              <Lock size={12} /> Photos are stored privately and are never shown to other motorists.
            </div>
          </div>

          <label>
            Contact information (optional)
            <input
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="Phone or email, if you're open to being contacted about this report"
            />
          </label>

          {error && (
            <div className="form-error">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <button className="primary wide" disabled={submitting || processing}>
            {submitting
              ? (photos.length ? 'Uploading photos…' : 'Submitting…')
              : (<>Submit Report <Send size={17} /></>)}
          </button>
        </form>
      </section>

      <div className="notice">
        <ShieldCheck size={19} />
        <div>
          <b>How reports are handled</b>
          <p>
            Submitting a report does not mark the enforcer as guilty or apply any disciplinary
            action automatically. An authorized LPSO administrator reviews every report before
            any action is taken. Your report is never visible to other motorists.
          </p>
        </div>
      </div>
    </>
  );
}
