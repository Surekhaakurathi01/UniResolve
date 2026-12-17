import { useMemo, useState, type DragEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  FileUp,
  Info,
  Lightbulb,
  Lock,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import type { Case } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { createCase } from '../../services/caseService';
import { ErrorBanner, FieldError, SpinnerButton } from '../../components/ui';
import { formatDate } from '../../utils/format';

const EXAMPLES = [
  '“The water pump in Hostel Block C has been broken for five days and we have to fetch water from Block A.”',
  '“My course refund for the dropped elective was approved but never reflected in my fee statement.”',
  '“The results portal shows my surname misspelled, and my scholarship verification keeps failing because of it.”',
];

const GUIDANCE = [
  'State what happened, when it started, and who is affected.',
  'Mention what you have already tried, if anything.',
  'Add deadlines that make the matter urgent.',
  'Keep it factual; attach evidence where possible.',
];

const MAX_CHARS = 5000;
const MAX_FILE_MB = 10;
const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];

interface Attachment {
  name: string;
  size: string;
  type: string;
}

export default function NewConcern() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [fileError, setFileError] = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [created, setCreated] = useState<Case | null>(null);
  const [dragging, setDragging] = useState(false);

  const tooShort = useMemo(() => description.trim().length < 30, [description]);
  const showDescError = touched && tooShort;

  const onFile = (file: File | undefined) => {
    setFileError('');
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFileError('Only PDF, PNG or JPG files are accepted.');
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setFileError(`Files must be under ${MAX_FILE_MB} MB.`);
      return;
    }
    setAttachment({
      name: file.name,
      size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
      type: file.type,
    });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    onFile(e.dataTransfer.files?.[0]);
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setTouched(true);
    setFormError('');
    if (tooShort) return;
    if (!user) return;
    setLoading(true);
    try {
      const c = await createCase(user, {
        description,
        hasAttachment: !!attachment,
      });
      setCreated(c);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setFormError('We could not submit your concern. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (created) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="card animate-slide-up p-8 text-center sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-50 text-teal-600">
            <CheckCircle2 size={32} />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-navy-700">
            Concern submitted
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-400">
            Your concern has been received and is entering routing review. The relevant
            departments will be linked shortly and you'll be notified at every step.
          </p>

          <div className="mx-auto mt-6 max-w-sm rounded-2xl border-2 border-dashed border-teal-200 bg-teal-50/50 p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Your case reference</p>
            <p className="mt-1 font-mono text-2xl font-extrabold text-navy-700">{created.reference}</p>
            <p className="mt-1 text-xs text-navy-400">
              Submitted {formatDate(created.createdAt)} · {created.departments.length} department
              {created.departments.length !== 1 ? 's' : ''} expected
            </p>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              className="btn-primary"
              onClick={() => navigate(`/cases/${created.reference}`)}
            >
              View case timeline
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                setCreated(null);
                setDescription('');
                setAttachment(null);
                setTouched(false);
              }}
            >
              Raise another concern
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="animate-slide-up">
        <h2 className="text-2xl font-extrabold tracking-tight text-navy-700">Raise a New Concern</h2>
        <p className="mt-1 text-sm text-navy-400">
          Describe your problem in your own words. UniResolve will route it to the right
          department or office.
        </p>
      </div>

      {formError && <div className="mt-5"><ErrorBanner message={formError} /></div>}

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <div className="card p-6">
          <label htmlFor="description" className="label text-base">
            Describe your problem...
          </label>
          <textarea
            id="description"
            className={`input min-h-[180px] resize-y leading-relaxed ${showDescError ? 'input-error' : ''}`}
            placeholder="Write what happened, when it started, who is affected, and any deadlines that matter…"
            value={description}
            maxLength={MAX_CHARS}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={showDescError}
          />
          <div className="mt-2 flex items-center justify-between">
            <FieldError message={showDescError ? 'Please describe the concern in at least 30 characters.' : ''} />
            <span
              className={`ml-auto text-xs font-medium ${
                description.length > MAX_CHARS - 500 ? 'text-amber-500' : 'text-navy-300'
              }`}
            >
              {description.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Guidance */}
        <div className="card border-l-4 border-l-teal-400 p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
            <Lightbulb size={16} className="text-teal-500" /> How to write a good description
          </h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {GUIDANCE.map((g) => (
              <li key={g} className="flex items-start gap-2 text-xs leading-relaxed text-navy-400">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" /> {g}
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-2 border-t border-navy-50 pt-3">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() =>
                  setDescription((d) => (d ? d : ex.slice(1, -1)))
                }
                className="w-full rounded-xl bg-navy-50/60 px-3.5 py-2.5 text-left text-xs italic leading-relaxed text-navy-500 transition-colors hover:bg-teal-50 hover:text-navy-600"
              >
                {ex} <span className="font-semibold not-italic text-teal-600">Use as draft →</span>
              </button>
            ))}
          </div>
        </div>

        {/* Attachment */}
        <div className="card p-6">
          <label className="label">Attach a document (optional)</label>
          {!attachment ? (
            <label
              className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                dragging ? 'border-teal-400 bg-teal-50' : 'border-navy-100 hover:border-teal-300 hover:bg-teal-50/30'
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-400">
                <FileUp size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold text-navy-600">
                  Drop a file here, or <span className="text-teal-600">browse</span>
                </p>
                <p className="mt-1 text-xs text-navy-400">
                  PDF, PNG or JPG · up to {MAX_FILE_MB} MB · receipts, screenshots, letters
                </p>
              </div>
              <input
                type="file"
                className="sr-only"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </label>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-navy-100 bg-navy-50/60 p-4">
              <Paperclip size={18} className="text-teal-600" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-navy-700">{attachment.name}</p>
                <p className="text-xs text-navy-400">{attachment.size}</p>
              </div>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-100 hover:text-navy-600"
                aria-label="Remove attachment"
              >
                <X size={16} />
              </button>
            </div>
          )}
          <FieldError message={fileError} />
        </div>

        {/* Privacy note */}
        <div className="flex items-start gap-3 rounded-2xl bg-navy-700 p-5 text-navy-100">
          <Lock size={18} className="mt-0.5 shrink-0 text-teal-400" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-white">Your privacy, by design</p>
            <p className="mt-1 text-navy-100/80">
              Your complete original concern will not automatically be shared with every
              department. UniResolve classifies the issue and each linked department receives
              only the information it needs to act. You can see exactly who is involved on
              your case timeline.
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-navy-200/70">
              <Info size={13} /> Read our <a href="#" className="font-semibold text-teal-400 hover:underline">data handling policy</a>
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 pb-2 sm:flex-row sm:justify-between">
          <Link to="/cases" className="btn-secondary">Cancel and view my cases</Link>
          <SpinnerButton type="submit" loading={loading} className="btn-primary sm:w-52">
            {loading ? 'Submitting…' : 'Submit concern'} <Send size={15} />
          </SpinnerButton>
        </div>
      </form>
    </div>
  );
}
