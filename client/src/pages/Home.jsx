import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useFetch } from '../useFetch';
import { useSite } from '../site';
import { SITE } from '../config';
import { fmtDot, firstAuthor } from '../util';
import Status from '../components/Status';
import { IconArticles, IconAuthors, IconReviewers, IconRight, IconCalendar, IconEye } from '../components/Icons';

const fmtNum = (n) => (n === undefined ? '–' : Number(n).toLocaleString());

export default function Home() {
  const site = useSite();
  const stats = useFetch('/stats');
  const news = useFetch('/announcements');
  const s = site?.settings || {};
  const title = s.site_title || SITE.name;
  const journals = site?.journals || [];
  const caption = (s.cover_caption || (journals.length ? `${journals.length} Journals` : '')).split('\n').filter(Boolean);
  const sections = site?.categories.length ? site.categories : site ? [{ id: 0, name: 'Articles', slug: '' }] : [];

  return (
    <div className="home">
      <section className="home-hero">
        <div className="container hero-row">
          <div className="hero-cover">
            {s.cover_image
              ? <img src={`/uploads/${s.cover_image}`} alt={`${title} cover`} />
              : <div className="cover-fallback">{title}</div>}
            {caption.length > 0 && (
              <div className="carousel-description">
                <b>{caption[0]}</b>
                {caption.slice(1).map((line) => <span key={line}><br />{line}</span>)}
              </div>
            )}
          </div>
          <div className="hero-side">
            <div className="user-info-container">
              <Stat icon={<IconArticles />} color={1} n={stats.data?.articles} label="Articles" />
              <Stat icon={<IconAuthors />} color={2} n={stats.data?.authors} label="Authors" />
              <Stat icon={<IconReviewers />} color={3} n={stats.data?.reviewers} label="Reviewers" />
            </div>
            <div className="col-divider" />
            <div className="announcement-list-container">
              <h3 className="title">Announcements</h3>
              <ul className="arrow-list">
                {news.data?.slice(0, 4).map((n) => (
                  <li key={n.id}>
                    <IconRight />
                    <div>
                      <Link to="/announcements" className="ann-title">{n.title}</Link>
                      <div className="ann-date">{fmtDot(n.published_at)}</div>
                    </div>
                  </li>
                ))}
              </ul>
              {news.data?.length > 0 && <div className="action-bar"><Link to="/announcements">More</Link></div>}
            </div>
          </div>
        </div>
      </section>

      <section className="home-journal">
        <div className="container journal-list-container">
          <h3 className="title">Journals</h3>
          <ul className="arrow-list">
            {journals.map((j) => (
              <li key={j.id}><IconRight /><Link className="journal-link" to={`/journals/${j.slug}`}>{j.name}</Link></li>
            ))}
          </ul>
        </div>
      </section>

      {sections.map((c, i) => <CategorySection key={c.id} category={c} shaded={i % 2 === 1} />)}
    </div>
  );
}

function Stat({ icon, color, n, label }) {
  return (
    <div className="info-block">
      <span className={`icon shape-color-${color}`}>{icon}</span>
      <strong>{fmtNum(n)}</strong>
      <span>{label}</span>
    </div>
  );
}

const TABS = [['popular', 'Popular'], ['recent', 'Recent']];

// Home page section for one subject category: Popular / Recent articles across all its journals.
function CategorySection({ category, shaded }) {
  const [tab, setTab] = useState('popular');
  const filter = category.slug ? `category=${encodeURIComponent(category.slug)}&` : '';
  const list = useFetch(`/articles?${filter}sort=${tab}&limit=10`);
  return (
    <section className={`home-article${shaded ? ' shaded' : ''}`}>
      <div className="container article-list-container">
        <div className="header">
          <h3 className="title">{category.name}</h3>
          <div className="tab" role="tablist">
            {TABS.map(([key, label]) => (
              <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>
        </div>
        {!list.data && <Status {...list} />}
        {list.data?.length === 0 && <p className="muted empty-list">No articles yet.</p>}
        <div className="list">
          {list.data?.map((a) => (
            <div className="article-list-item" key={a.id}>
              <Link className="item-title" to={`/articles/${a.id}`} title={a.title}><h4>{a.title}</h4></Link>
              <div className="item-description">
                <span className="item-authors">{firstAuthor(a.authors)}</span>
                <span className="item-meta">
                  {a.published_at && <><IconCalendar /><span>{fmtDot(a.published_at)}</span><span>/</span></>}
                  <IconEye /><span>{Number(a.views).toLocaleString()}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
