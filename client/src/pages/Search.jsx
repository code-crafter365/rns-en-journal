import { Link, useSearchParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useFetch } from '../useFetch';
import Status from '../components/Status';
import { issueLabel } from '../util';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const journal = params.get('journal') || '';
  const [input, setInput] = useState(q);
  useEffect(() => setInput(q), [q]);
  const journals = useFetch('/journals');
  const qs = new URLSearchParams({ q, ...(journal && { journal }) }).toString();
  const results = useFetch(q ? `/search?${qs}` : null);

  const submit = (e) => {
    e.preventDefault();
    setParams({ q: input.trim(), ...(journal && { journal }) });
  };

  return (
    <>
      <h1>Search</h1>
      <form className="search-form" onSubmit={submit}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Title, author, keyword…" />
        <select value={journal} onChange={(e) => setParams({ q, ...(e.target.value && { journal: e.target.value }) })}>
          <option value="">All journals</option>
          {journals.data?.map((j) => <option key={j.id} value={j.slug}>{j.name}</option>)}
        </select>
        <button className="btn">Search</button>
      </form>
      {q && <Status {...results} />}
      {results.data && q && <p className="muted">{results.data.length} result(s) for “{q}”</p>}
      <ul className="toc">
        {q && results.data?.map((a) => (
          <li key={a.id}>
            <div>
              <Link to={`/articles/${a.id}`}>{a.title}</Link>
              <div className="muted small">{a.authors} · {a.journal_name}, {issueLabel(a)}</div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
