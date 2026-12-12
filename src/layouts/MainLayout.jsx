import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function MainLayout({ user, onLogout, notice }) {
  return (
    <div className="app-shell">
      <Navbar user={user} onLogout={onLogout} />
      {notice && (
        <div className="container">
          <p className="alert alert-success notice-bar" role="status">
            {notice}
          </p>
        </div>
      )}
      <main className="main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
