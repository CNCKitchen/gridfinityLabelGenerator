import { Generator } from "./Generator";
import { SiteFooter, SiteHeader } from "./components/SiteFrame";

/** The standalone page on GitHub Pages. */
export function App() {
  return (
    <>
      <SiteHeader />
      <main className="wrap">
        <div className="page-head">
          <h1>Gridfinity label generator</h1>
          <p>
            Two-colour labels that snap into the{" "}
            <a
              href="https://www.printables.com/model/592545-gridfinity-bin-with-printable-label-by-pred-parame"
              target="_blank"
              rel="noopener noreferrer"
            >
              Gridfinity bin with printable label by Pred
            </a>
            .
          </p>
        </div>
        <Generator />
      </main>
      <SiteFooter />
    </>
  );
}
