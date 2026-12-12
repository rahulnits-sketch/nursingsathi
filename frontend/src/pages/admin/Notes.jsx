import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApi } from '../../lib/hooks';
import { post, put, del } from '../../lib/api';
import { Loader, ErrorBox, Empty } from '../../components/ui';
import { Modal, Field, Toggle, LinesInput, ConfirmButton, PageTitle, Badge, useToast } from '../../components/admin/ui';

const blank = { title: '', subject: '', category: 'clinical', content: '', keyPoints: [], isPublished: true, sortOrder: 0 };

function NoteForm({ initial, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState(initial);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  const save = async (e) => {
    e.preventDefault();
    try {
      const body = { ...f, sortOrder: Number(f.sortOrder) || 0 };
      if (f.id) await put(`/admin/notes/${f.id}`, body);
      else await post('/admin/notes', body);
      toast('Note saved');
      onSaved();
    } catch (e2) {
      setErr(e2.message);
    }
  };
  return (
    <Modal title={f.id ? 'Edit note' : 'New note'} onClose={onClose} wide>
      <form onSubmit={save} className="space-y-3">
        {err && <ErrorBox message={err} />}
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Title *" className="sm:col-span-2">
            <input className="input" required minLength={2} value={f.title} onChange={set('title')} />
          </Field>
          <Field label="Subject">
            <input className="input" value={f.subject} onChange={set('subject')} placeholder="Pharmacology" />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Type">
            <select className="input" value={f.category} onChange={set('category')}>
              <option value="clinical">Clinical tip</option>
              <option value="exam">Exam tip</option>
            </select>
          </Field>
          <Field label="Order" hint="Smaller number shows first">
            <input type="number" className="input" value={f.sortOrder} onChange={set('sortOrder')} />
          </Field>
          <div className="flex items-end pb-2">
            <Toggle checked={f.isPublished} onChange={set('isPublished')} label="Show on site" />
          </div>
        </div>
        <Field label="Note *">
          <textarea className="input" rows={6} required value={f.content} onChange={set('content')} />
        </Field>
        <Field label="Key points" hint="One point per line">
          <LinesInput value={f.keyPoints} onChange={set('keyPoints')} rows={5} />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-light">
            Cancel
          </button>
          <button className="btn-primary">Save note</button>
        </div>
      </form>
    </Modal>
  );
}

export default function NotesPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi('/admin/notes');
  const [editing, setEditing] = useState(null);
  return (
    <>
      <PageTitle
        title="High-yield notes"
        sub="Clinical tips and exam tips shown in the Notes tab."
        action={
          <button onClick={() => setEditing(blank)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add note
          </button>
        }
      />
      {loading && <Loader />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && data.notes.length === 0 && <Empty title="No notes yet" />}
      <div className="grid gap-2 md:grid-cols-2">
        {data?.notes.map((n) => (
          <div key={n.id} className="card flex items-start gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex gap-1.5">
                <Badge color={n.category === 'exam' ? 'amber' : 'green'}>{n.category === 'exam' ? 'Exam tip' : 'Clinical'}</Badge>
                {!n.isPublished && <Badge>Hidden</Badge>}
              </div>
              <div className="mt-1 font-bold text-slate-900">{n.title}</div>
              <div className="text-xs text-slate-500">{n.subject}</div>
              <p className="mt-1 line-clamp-2 text-xs text-slate-600">{n.content}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <button onClick={() => setEditing(n)} className="rounded-lg px-2.5 py-1 text-xs font-bold text-nurse-700 hover:bg-nurse-50">
                Edit
              </button>
              <ConfirmButton
                onConfirm={async () => {
                  await del(`/admin/notes/${n.id}`).catch((e) => toast(e.message, 'error'));
                  reload();
                }}
              />
            </div>
          </div>
        ))}
      </div>
      {editing && (
        <NoteForm
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </>
  );
}
