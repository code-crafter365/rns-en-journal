import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { SITE } from '../config';
import { useFetch } from '../useFetch';
import { SiteContext } from '../site';
import { IconRight } from './Icons';

const initials = (s) => s.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 3).map((w) => w[0]).join('') || 'J';
const fmtNum = (n) => Number(n || 0).toLocaleString();

export default function Layout() {
  const site = useFetch('/site');
  const s = site.data?.settings || {};
  const title = s.site_title || SITE.name;
  const description = s.site_description || SITE.tagline;
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const isHome = useLocation().pathname === '/';
  useEffect(() => { document.title = title; }, [title]);

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <SiteContext.Provider value={site.data}>
      <div className="app">
        <header className="main-header">
          <div className="header-main-bar">
            {s.banner_image && <img className="header-building" src={`/uploads/${s.banner_image}`} alt="" />}
            <div className="header-back">
              <Link to="/" className="header-logo" aria-label={title}>
                {s.logo
                  ? <img src={`/uploads/${s.logo}`} width="120" alt="Logo" />
                  : <span className="header-mark" aria-hidden>{initials(title)}</span>}
              </Link>
              <div className="header-content">
                <Link to="/" className="header-title">{title}</Link>
                <span className="header-subtitle">{description}</span>
                <nav className="header-menu">
                  <NavLink to="/" end>Home</NavLink>
                  <NavLink to="/journals">Journals</NavLink>
                  <NavLink to="/announcements">Announcements</NavLink>
                  <NavLink to="/page/about">About</NavLink>
                  <NavLink to="/page/guidelines">For Authors</NavLink>
                  <NavLink to="/page/contact">Contact</NavLink>
                  <form className="header-search" onSubmit={submit} role="search">
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles…" aria-label="Search articles" />
                  </form>
                </nav>
              </div>
            </div>
          </div>
          <div className="white-bar" />
          <div className="darkred-bar" />
        </header>
        {isHome ? <main><Outlet /></main> : <main className="wrap main"><Outlet /></main>}
        <Footer data={site.data} title={title} />
      </div>
    </SiteContext.Provider>
  );
}

function Member({ m }) {
  return (
    <div className="footer-description">
      <span className="px-2">{m.name}{m.job_title ? ',' : ''}</span>
      {m.job_title && <span className="px-4">{m.job_title}</span>}
      {m.email && <a className="px-4" href={`mailto:${m.email}`}>{m.email}</a>}
    </div>
  );
}

function Footer({ data, title }) {
  const s = data?.settings || {};
  const { chief = [], editors = [] } = data?.board || {};
  return (
    <>
      <footer className="main-footer">
        <div className="footer-grid">
          <section className="footer-editorial-board">
            <h3>Editorial Board</h3>
            {chief.length > 0 && <><h4><IconRight /> Editor in Chief</h4>{chief.map((m) => <Member key={m.id} m={m} />)}</>}
            {editors.length > 0 && <><h4><IconRight /> Editors</h4>{editors.map((m) => <Member key={m.id} m={m} />)}</>}
            {!chief.length && !editors.length && <Link to="/page/editorial-board">View the editorial board</Link>}
          </section>
          <section className="footer-journals">
            <h3>Journals</h3>
            <ul className="arrow-list">
              {data?.journals.map((j) => <li key={j.id}><IconRight /><Link className="journal-link" to={`/journals/${j.slug}`}>{j.name}</Link></li>)}
            </ul>
          </section>
          <section>
            <div className="footer-stats">
              <div><strong className="stats-value">{fmtNum(data?.totals.views)}</strong><strong className="stats-name">Total Views</strong></div>
              <div><strong className="stats-value">{fmtNum(data?.totals.downloads)}</strong><strong className="stats-name">Total Downloads</strong></div>
            </div>
            <div className="footer-address">
              <h2>{s.publisher_name || title} :</h2>
              {s.publisher_address && <h3 className="address-detail prewrap">{s.publisher_address}</h3>}
            </div>
            {s.publisher_email && <div className="footer-contact"><span>Email: </span><a href={`mailto:${s.publisher_email}`}>{s.publisher_email}</a></div>}
            {s.submission_email && <div className="footer-contact"><span>Submission: </span><a href={`mailto:${s.submission_email}`}>{s.submission_email}</a></div>}
          </section>
        </div>
      </footer>
      <footer className="footer-copyright">
        {s.copyright_text || `© ${new Date().getFullYear()} ${s.publisher_name || title}. All rights reserved.`}
      </footer>
    </>
  );
}
