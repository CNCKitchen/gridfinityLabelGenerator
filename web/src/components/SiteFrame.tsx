// Header and footer of cnckitchen.com, so the generator reads as part of the site.
const SITE = "https://www.cnckitchen.com";

const NAV = [
  { label: "Blog", href: `${SITE}/blog` },
  { label: "Apps", href: `${SITE}/tools`, current: true },
  { label: "Store", href: `${SITE}/store`, external: true },
  { label: "Resellers", href: `${SITE}/reseller` },
  { label: "Support", href: `${SITE}/support-me` },
  { label: "About", href: `${SITE}/about` },
  { label: "Contact", href: `${SITE}/contact` },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <a href={SITE} className="logo" aria-label="CNC Kitchen home">
          <img src={`${import.meta.env.BASE_URL}logo-mark.png`} alt="" width="38" height="38" />
          CNC<span className="logo-word">KITCHEN</span>
        </a>
        <nav aria-label="Main">
          <ul className="nav-list">
            {NAV.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  className={item.external ? "nav-external" : undefined}
                  aria-current={item.current ? "true" : undefined}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <>
      <section className="store-band">
        <div className="wrap store-inner">
          <div>
            <h2>Quality parts, properly sourced</h2>
            <p>Heat-set inserts, fasteners and installation tools for 3D printed parts.</p>
          </div>
          <a className="btn btn-solid" href="https://geni.us/CNCStoreLabelGen" target="_blank" rel="noopener noreferrer">
            Visit the store
          </a>
        </div>
      </section>
      <footer className="site-footer">
        <div className="wrap footer-inner">
          <p>
            Found a bug or missing a feature? Open an issue on{" "}
            <a href="https://github.com/CNCKitchen/gridfinityLabelGenerator/issues">GitHub</a> or comment on{" "}
            <a href="https://www.printables.com/model/1635048-gridfinity-label-generator-web-app">Printables</a>.
          </p>
          <ul className="footer-list">
            <li><a href="https://github.com/CNCKitchen/gridfinityLabelGenerator">Source code</a></li>
            <li><a href={`${SITE}/impressum`}>Impressum</a></li>
            <li><a href={`${SITE}/datenschutz`}>Datenschutz</a></li>
          </ul>
        </div>
      </footer>
    </>
  );
}
