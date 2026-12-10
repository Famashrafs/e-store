/**
 * The brand mark: the tile with the E, in a version for light surfaces and one
 * for dark ones. Both are in the DOM and the theme decides which shows, so the
 * logo never disappears when the theme flips.
 */
type Tone = "dark" | "light";

const SOURCES: Record<Tone, string> = {
  dark: "/brand/logo-a.svg",
  light: "/brand/logo-a-light.svg",
};

interface LogoProps {
  /** Which artwork to use when the page is not theme-aware (footer, auth panel). */
  tone?: Tone;
  className?: string;
}

function Logo({ tone = "dark", className = "" }: LogoProps) {
  if (tone === "light") {
    return <img src={SOURCES.light} alt="E-STORE" className={className} />;
  }

  return (
    <>
      <img
        src={SOURCES.dark}
        alt="E-STORE"
        className={`dark:hidden ${className}`}
      />
      <img
        src={SOURCES.light}
        alt=""
        aria-hidden="true"
        className={`hidden dark:block ${className}`}
      />
    </>
  );
}

export default Logo;
