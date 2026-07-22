import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { House } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import styles from './Layout.module.css';

function navClass({ isActive }: { isActive: boolean }) {
  return isActive ? `${styles.link} ${styles.linkActive}` : styles.link;
}

export default function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate('/');
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.logo}>
            <House size={20} strokeWidth={2.2} />
            <span>RoomShare</span>
          </Link>

          <nav className={styles.nav}>
            <NavLink to="/" end className={navClass}>
              Browse rooms
            </NavLink>
            <NavLink to="/post" className={navClass}>
              Post a listing
            </NavLink>
            {user && (
              <NavLink to="/messages" className={navClass}>
                Messages
              </NavLink>
            )}
          </nav>

          <div className={styles.actions}>
            {user ? (
              <>
                <span className={styles.who}>{user.name}</span>
                <button type="button" className={styles.loginBtn} onClick={handleSignOut}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={styles.loginBtn}>
                  Log in
                </Link>
                <Link to="/signup" className={styles.signupBtn}>
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p className={styles.footerText}>
            RoomShare — helping people find a room and a community in Australia.
          </p>
          <a
            className={styles.footerLink}
            href="https://github.com/dhruvkorataus-star/roomshare"
            target="_blank"
            rel="noreferrer"
          >
            View source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
