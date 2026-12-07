import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { session } from './api';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import { ArticleList, ArticleForm } from './pages/Articles';
import { IssueList, IssueForm } from './pages/Issues';
import { JournalList, JournalForm } from './pages/Journals';
import { CategoryList, CategoryForm } from './pages/Categories';
import { AnnouncementList, AnnouncementForm } from './pages/Announcements';
import { PageList, PageForm } from './pages/Pages';
import Publish from './pages/Publish';
import Settings from './pages/Settings';
import { BoardList, BoardForm } from './pages/Board';
import { ImportList, ImportBatch, ImportItem } from './pages/Imports';
import DbExport from './pages/DbExport';

const NAV = [
  ['/', 'Dashboard'],
  ['/imports', 'PDF import'],
  ['/articles', 'Articles'],
  ['/issues', 'Issues'],
  ['/categories', 'Categories'],
  ['/journals', 'Journals'],
  ['/announcements', 'Announcements'],
  ['/pages', 'Pages'],
  ['/board', 'Editorial board'],
  ['/settings', 'Site settings'],
  ['/db-export', 'DB export'],
  ['/publish', 'Publish'],
];

export default function App() {
  const [authed, setAuthed] = useState(Boolean(session.get()));
  useEffect(() => {
    const onLogout = () => setAuthed(false);
    window.addEventListener('cms:logout', onLogout);
    return () => window.removeEventListener('cms:logout', onLogout);
  }, []);

  if (!authed) return <Login onLogin={(t) => { session.set(t); setAuthed(true); }} />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo">Journal CMS<small>Local editor</small></div>
        <nav>
          {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        </nav>
        <button className="logout" onClick={() => { session.clear(); setAuthed(false); }}>Log out</button>
      </aside>
      <main className="content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/imports" element={<ImportList />} />
          <Route path="/imports/:id" element={<ImportBatch />} />
          <Route path="/imports/:id/items/:item" element={<ImportItem />} />
          <Route path="/articles" element={<ArticleList />} />
          <Route path="/articles/:id" element={<ArticleForm />} />
          <Route path="/issues" element={<IssueList />} />
          <Route path="/issues/:id" element={<IssueForm />} />
          <Route path="/categories" element={<CategoryList />} />
          <Route path="/categories/:id" element={<CategoryForm />} />
          <Route path="/journals" element={<JournalList />} />
          <Route path="/journals/:id" element={<JournalForm />} />
          <Route path="/announcements" element={<AnnouncementList />} />
          <Route path="/announcements/:id" element={<AnnouncementForm />} />
          <Route path="/pages" element={<PageList />} />
          <Route path="/pages/:slug" element={<PageForm />} />
          <Route path="/board" element={<BoardList />} />
          <Route path="/board/:id" element={<BoardForm />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/db-export" element={<DbExport />} />
          <Route path="/publish" element={<Publish />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
