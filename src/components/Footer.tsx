import Image from "next/image";

export default function Footer() {
  return (
    <footer className="flex flex-col items-center gap-2 p-4 text-center text-xs text-neutral-500">
      <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
        <Image src="/tmdb-logo.svg" alt="The Movie Database (TMDB)" width={96} height={13} />
      </a>
      <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    </footer>
  );
}
