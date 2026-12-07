import { useParams } from 'react-router-dom';
import { useFetch } from '../useFetch';
import Status from '../components/Status';

export default function StaticPage() {
  const { slug } = useParams();
  const { data, ...st } = useFetch(`/pages/${slug}`);
  if (!data) return <Status {...st} />;
  return (
    <article className="prose">
      <h1>{data.title}</h1>
      <p className="prewrap">{data.body}</p>
    </article>
  );
}
