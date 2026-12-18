import Image from "next/image";

export default function Footer() {
  return (
    <footer className="flex shrink-0 items-center justify-center gap-3 px-4 py-2 text-[10px] leading-tight text-neutral-500">
      <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer" className="shrink-0 opacity-70 transition-opacity hover:opacity-100">
        <Image src="/tmdb-logo.svg" alt="The Movie Database (TMDB)" width={64} height={8} />
      </a>
      <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </footer>
  );
}
