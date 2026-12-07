import { Link } from 'react-router-dom';
import { useFetch } from '../useFetch';
import Status from '../components/Status';

export default function Journals() {
  const { data, ...st } = useFetch('/journals');
  return (
    <>
      <h1>Journals</h1>
      <Status {...st} />
      <div className="grid-cards">
        {data?.map((j) => (
          <Link key={j.id} to={`/journals/${j.slug}`} className="card journal-card">
            <h3>{j.name}</h3>
            {j.issn && <div className="muted small">ISSN {j.issn}</div>}
            <p>{j.description}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
