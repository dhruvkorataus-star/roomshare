import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { House, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMessages } from '../context/MessagesContext';
import styles from './Layout.module.css';

function navClass({ isActive }: { isActive: boolean }) {
  return isActive ? `${styles.link} ${styles.linkActive}` : styles.link;
}

export default function Layout() {
  const { user, signOut } = useAuth();
  const { unreadCount } = useMessages();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  function handleSignOut() {
    closeMenu();
    signOut();
    navigate('/');
  }

  const navLinks = (
    <>
      <NavLink to="/" end className={navClass} onClick={closeMenu}>
        Browse rooms
      </NavLink>
      <NavLink to="/post" className={navClass} onClick={closeMenu}>
        Post a listing
      </NavLink>
      {user && (
        <>
          <NavLink to="/my-listings" className={navClass} onClick={closeMenu}>
            My listings
          </NavLink>
          <NavLink to="/messages" className={navClass} onClick={closeMenu}>
            Messages
            {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
          </NavLink>
        </>
      )}
    </>
  );

  const authActions = user ? (
    <>
      <span className={styles.who}>{user.name}</span>
      <button type="button" className={styles.loginBtn} onClick={handleSignOut}>
        Log out
      </button>
    </>
  ) : (
    <>
      <Link to="/login" className={styles.loginBtn} onClick={closeMenu}>
        Log in
      </Link>
      <Link to="/signup" className={styles.signupBtn} onClick={closeMenu}>
        Sign up
      </Link>
    </>
  );

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.logo} onClick={closeMenu}>
            <House size={20} strokeWidth={2.2} />
            <span>RoomShare</span>
          </Link>

          <nav className={styles.nav}>{navLinks}</nav>

          <div className={styles.actions}>{authActions}</div>

          <button
            type="button"
            className={styles.hamburger}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuOpen && (
          <div className={styles.mobileMenu}>
            <nav className={styles.mobileNav}>{navLinks}</nav>
            <div className={styles.mobileActions}>{authActions}</div>
          </div>
        )}
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <span className={styles.footerLogo}>
              <House size={18} strokeWidth={2.2} />
              RoomShare
            </span>
            <p className={styles.footerTagline}>
              Find a room and a community when you are new to a city.
            </p>
          </div>

          <nav className={styles.footerNav}>
            <Link to="/" className={styles.footerLink}>
              Browse rooms
            </Link>
            <Link to="/post" className={styles.footerLink}>
              Post a listing
            </Link>
            <a
              className={styles.footerLink}
              href="https://github.com/dhruvkorataus-star/roomshare"
              target="_blank"
              rel="noreferrer"
            >
              Source on GitHub
            </a>
          </nav>
        </div>

        <div className={styles.footerBar}>
          <span>© {new Date().getFullYear()} RoomShare</span>
          <span>A portfolio project by Dharmesh Korat</span>
        </div>
      </footer>
    </div>
  );
}
