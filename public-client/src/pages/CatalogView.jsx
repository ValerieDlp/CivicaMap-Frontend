import { MAIN_APP_URL } from '../config.js';
import { useMemo, useState } from 'react';
import ResourceCard from '../components/ResourceCard.jsx';
import { useInteraction } from '../context/InteractionContext.jsx';

export default function CatalogView() {
  const { catalog, loading, error } = useInteraction();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const categories = useMemo(
    () => ['Todas', ...new Set(catalog.map((item) => item.tipo || item.categoria).filter(Boolean))],
    [catalog],
  );
  const filtered = catalog.filter((item) => {
    const matchesText = `${item.nombre} ${item.descripcion || ''}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === 'Todas' || (item.tipo || item.categoria) === category;
    return matchesText && matchesCategory;
  });

  return (
    <main className="page-shell">
      <div className="catalog-back-link">
        <a className="button button-outline" href={MAIN_APP_URL}>
          <i className="bi bi-arrow-left" aria-hidden="true" />
          Regresar a CivicaMap
        </a>
      </div>
      <section className="hero">
        <div>
          <span className="eyebrow">Servicios para tu comunidad</span>
          <h1>Encuentra lo que necesitas.<br /><span>Participa en tu ciudad.</span></h1>
          <p>Explora servicios públicos y guarda tus opciones para cuando las necesites.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="hero-orbit orbit-one" />
          <span className="hero-orbit orbit-two" />
          <span className="hero-pin">⌖</span>
        </div>
      </section>

      <section className="catalog-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Catálogo público</span>
            <h2>Servicios disponibles</h2>
          </div>
          <span className="result-count">{catalog.length} servicios</span>
        </div>
        <div className="catalog-filters">
          <label className="search-field">
            <span className="sr-only">Buscar servicio</span>
            <span aria-hidden="true">⌕</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar un servicio..." />
          </label>
          <label className="select-field">
            <span className="sr-only">Filtrar por categoría</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {categories.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
        </div>

        {loading && <div className="state-panel">Cargando el catálogo…</div>}
        {!loading && error && (
          <div className="state-panel state-error" role="alert">
            <strong>No se pudo cargar el catálogo.</strong>
            <p>{error}</p>
            <p>Comprueba que la API de CívicaMap esté activa y que CORS permita este origen.</p>
          </div>
        )}
        {!loading && !error && filtered.length === 0 && (
          <div className="state-panel">No encontramos servicios para esa búsqueda.</div>
        )}
        {!loading && !error && filtered.length > 0 && (
          <div className="resource-grid">
            {filtered.map((resource) => <ResourceCard key={resource.id} resource={resource} />)}
          </div>
        )}
      </section>
    </main>
  );
}
