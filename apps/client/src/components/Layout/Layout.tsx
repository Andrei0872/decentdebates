import layoutStyles from "./Layout.module.scss";

import { ReactNode } from "react";
import Navbar from "../Navbar/Navbar";

interface Props {
  children: ReactNode;
}

export default function Layout({ children }: Props) {
  return (
    <div className={layoutStyles.container}>
      <a className={layoutStyles.skipLink} href="#content">
        Skip to content
      </a>

      <header className={layoutStyles.header}>
        <p className={layoutStyles.title}>Decent Debates</p>
        <Navbar />
      </header>

      <main id="content" tabIndex={-1} className={layoutStyles.main}>
        {children}
      </main>

      <footer className={layoutStyles.footer}>
        <p>
          Created by{" "}
          <a target="_blank" className="link" href="https://andreigatej.dev">
            Andrei Gatej
          </a>
        </p>
      </footer>
    </div>
  );
}
