import { ArcMark } from "./Icons";

export function SiteHeader() {
  return (
    <header className="site-header" id="top">
      <div className="container header-inner">
        <a className="brand" href="#top" aria-label="ArcRoute, back to top">
          <ArcMark size={28} className="brand-mark" />
          <span className="brand-name">ArcRoute</span>
        </a>
        <nav aria-label="Primary">
          <ul className="nav-list">
            <li>
              <a href="#planner">Planner</a>
            </li>
            <li className="nav-optional">
              <a href="#route">Route</a>
            </li>
            <li>
              <a href="#tracker">Tracker</a>
            </li>
            <li className="nav-optional">
              <a href="#arc-notes">Arc notes</a>
            </li>
            <li className="nav-source">
              <a href="#sources">Sources</a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
