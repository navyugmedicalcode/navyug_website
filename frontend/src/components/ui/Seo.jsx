import { useSite } from '../../lib/site.jsx';

/**
 * Per-page <title> and meta description. React 19 hoists these into <head>.
 * `jsonLd` adds structured data for Google (hospital, doctor, article…).
 */
export default function Seo({ title, description, image, jsonLd, noindex }) {
  const { settings } = useSite();
  const name = settings.hospitalName || 'Navyug Medical Center';
  const fullTitle = title ? `${title} | ${name}` : settings.seo?.metaTitle || name;
  const desc = description || settings.seo?.metaDescription || settings.shortDescription;
  return (
    <>
      <title>{fullTitle}</title>
      {desc && <meta name="description" content={desc} />}
      <meta property="og:title" content={fullTitle} />
      {desc && <meta property="og:description" content={desc} />}
      {image && <meta property="og:image" content={image} />}
      {noindex && <meta name="robots" content="noindex" />}
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </>
  );
}
