import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Journals from './pages/Journals';
import Journal from './pages/Journal';
import Issue from './pages/Issue';
import Article from './pages/Article';
import Search from './pages/Search';
import Announcements from './pages/Announcements';
import StaticPage from './pages/StaticPage';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="journals" element={<Journals />} />
        <Route path="journals/:slug" element={<Journal />} />
        <Route path="issues/:id" element={<Issue />} />
        <Route path="articles/:id" element={<Article />} />
        <Route path="search" element={<Search />} />
        <Route path="announcements" element={<Announcements />} />
        <Route path="page/:slug" element={<StaticPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
