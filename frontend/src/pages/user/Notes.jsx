import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Search, Stethoscope, Lightbulb, ChevronDown } from 'lucide-react';
import { useApi, useTitle } from '../../lib/hooks';
import { ErrorBox, Empty, CardSkeleton } from '../../components/ui';

export default function Notes() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'all';
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');
  const [openId, setOpenId] = useState(null);
  useTitle('High-Yield Notes');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(term.trim()), 300);
    return () => clearTimeout(t);
  }, [term]);

  const { data, error, loading, reload } = useApi(`/notes?category=${tab}&q=${encodeURIComponent(debounced)}`);

  const tabs = [
    ['all', 'All Topics'],
    ['clinical', 'Clinical Tips'],
    ['exam', 'Exam Tips'],
  ];

  return (
    <div className="page">
      <div className="rounded-3xl bg-gradient-to-r from-nurse-900 to-nurse-800 p-4 text-white shadow-md md:flex md:items-center md:justify-between md:gap-6 md:p-6">
        <div className="flex items-center space-x-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400 font-black text-nurse-950">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-black md:text-xl">High-Yield Nursing Notes</h1>
            <p className="text-[11px] text-nurse-200">Exam tips, priority nursing actions and key points</p>
          </div>
        </div>
        <div className="relative mt-3 md:mt-0 md:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Search a topic (e.g. Pharmacology)…"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="w-full rounded-xl border border-nurse-700/60 bg-nurse-950/70 py-2.5 pl-9 pr-3 text-base text-white placeholder-nurse-300/60 focus:border-amber-400 focus:outline-none sm:text-xs"
          />
        </div>
      </div>

      <div className="sticky top-[calc(env(safe-area-inset-top)+3.75rem)] z-20 -mx-4 space-y-2 bg-slate-100/95 px-4 py-2 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <div className="flex space-x-1.5 text-xs font-bold md:max-w-md">
          {tabs.map(([k, label]) => (
            <button
              key={k}
              onClick={() => setParams(k === 'all' ? {} : { tab: k }, { replace: true })}
              aria-pressed={tab === k}
              className={`seg ${tab === k ? 'border-nurse-800 bg-nurse-800 text-white' : 'border-slate-200 bg-white text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}

      {/* Two columns on tablets; each column flows on its own so opened notes do not leave gaps */}
      <div className="space-y-3 md:columns-2 md:gap-4 md:space-y-0 [&>*]:md:mb-4 [&>*]:md:break-inside-avoid">
        {loading && !data && <CardSkeleton count={4} className="h-24" />}
        {data && data.notes.length === 0 && <Empty title="No notes found" text="Try another word or tab." />}
        {data?.notes.map((n) => {
          const open = openId === n.id;
          const isExam = n.category === 'exam';
          return (
            <div key={n.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <button
                onClick={() => setOpenId(open ? null : n.id)}
                aria-expanded={open}
                className="flex w-full items-start gap-3 p-4 text-left active:bg-slate-50"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isExam ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}
                >
                  {isExam ? <Lightbulb className="h-4 w-4" /> : <Stethoscope className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  {n.subject && <div className="text-[10px] font-bold uppercase tracking-wide text-nurse-600">{n.subject}</div>}
                  <div className="text-sm font-bold leading-snug text-slate-900">{n.title}</div>
                  {!open && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{n.content}</p>}
                </div>
                <ChevronDown className={`mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && (
                <div className="space-y-3 border-t border-slate-100 px-4 pb-4 pt-3">
                  <div
                    className={`whitespace-pre-line rounded-r-2xl border-l-4 p-3 text-xs font-medium leading-relaxed ${isExam ? 'border-amber-500 bg-amber-50 text-amber-950' : 'border-emerald-600 bg-emerald-50 text-emerald-950'}`}
                  >
                    {n.content}
                  </div>
                  {n.keyPoints.length > 0 && (
                    <ul className="space-y-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
                      {n.keyPoints.map((k, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-black text-nurse-600">•</span>
                          <span className="leading-relaxed">{k}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
