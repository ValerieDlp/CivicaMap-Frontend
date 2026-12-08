import './bootstrap';
import '../css/app.css';
import { getApiErrorMessage, RecursosService } from './services/recursosService.js';
import { AuthService } from './services/authService.js';
import { StaffAuthService } from './services/staffAuthService.js';
import { ADMIN_LOGIN_ROUTE, STAFF_LOGIN_ROUTE, SessionService } from './services/sessionService.js';

// URL del apartado público (cliente React). En producción: VITE_PUBLIC_APP_URL
const PUBLIC_APP_URL = import.meta.env.VITE_PUBLIC_APP_URL || 'http://localhost:5174/';
const app = document.querySelector('#app');
const API = window.axios;
// Usuario CLIENTE autenticado (las vistas de cliente lo usan). La sesión administrativa se consulta con SessionService.isAdmin().
let currentUser = null;
const syncCurrentUser = () => {
    currentUser = SessionService.isAuthenticated() && !SessionService.isAdmin() && !SessionService.isStaff()
        ? SessionService.getUser()
        : null;
};
const IMAGE_PLACEHOLDER = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22800%22 height=%22450%22 viewBox=%220 0 800 450%22%3E%3Crect width=%22800%22 height=%22450%22 fill=%22%23e9ecef%22/%3E%3Cpath d=%22M0 360l190-170 130 120 130-150 350 290H0z%22 fill=%22%23ced4da%22/%3E%3Ccircle cx=%22590%22 cy=%22125%22 r=%2240%22 fill=%22%23ced4da%22/%3E%3Ctext x=%22400%22 y=%22420%22 text-anchor=%22middle%22 font-family=%22sans-serif%22 font-size=%2224%22 fill=%22%236c757d%22%3EImagen no disponible%3C/text%3E%3C/svg%3E';

const escapeHtml = (value = '') =>
    String(value).replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[character]);

const route = () => {
    const path = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    return path || 'inicio';
};

const navigate = (path) => {
    window.location.hash = `/${path}`;
};

const envelopeData = (response) => response.data?.data;

const apiErrorMessage = getApiErrorMessage;

const alertBox = (message, type = 'danger') =>
    `<div class="alert alert-${type}" role="alert">${escapeHtml(message)}</div>`;

const bindImageFallbacks = (container) => {
    container.querySelectorAll('img[data-fallback]').forEach((image) => {
        image.onerror = () => {
            image.onerror = null;
            const imageLink = image.closest('a');
            if (imageLink) imageLink.href = IMAGE_PLACEHOLDER;
            image.src = IMAGE_PLACEHOLDER;
        };
    });
};

const loadingIndicator = (message) => `
    <div class="text-center py-5" role="status" aria-live="polite">
        <div class="spinner-border text-primary mb-3" aria-hidden="true"></div>
        <p class="text-secondary mb-0">${escapeHtml(message)}</p>
    </div>`;

const pageTitle = (eyebrow, title, description = '') => `
    <div class="text-center mb-4">
        <span class="badge text-bg-primary mb-2">${escapeHtml(eyebrow)}</span>
        <h1 class="fw-bold">${escapeHtml(title)}</h1>
        ${description ? `<p class="text-secondary">${escapeHtml(description)}</p>` : ''}
    </div>`;

const adminHeader = () => {
    const user = SessionService.getUser();
    const links = [
        ['admin/dashboard', 'bi-speedometer2', 'Dashboard'],
        ['admin/reportes', 'bi-file-earmark-text', 'Reportes'],
        ['admin/catalogo', 'bi-shop', 'Catálogo público'],
        ['admin/roles', 'bi-people', 'Roles y personal'],
    ];

    return `
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark sticky-top shadow-sm" data-admin-navbar>
        <div class="container">
            <a class="navbar-brand d-flex align-items-center" href="#/admin/dashboard">
                <span class="brand-icon"><i class="bi bi-shield-lock-fill"></i></span>CivicaMap <span class="badge text-bg-warning ms-2">Admin</span>
            </a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-label="Abrir menú">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="mainNav">
                <ul class="navbar-nav me-auto align-items-lg-center gap-lg-1">
                    ${links.map(([path, icon, label]) => `<li class="nav-item"><a class="nav-link${route() === path ? ' active' : ''}" href="#/${path}"><i class="bi ${icon} me-1"></i>${label}</a></li>`).join('')}
                    <li class="nav-item"><a class="nav-link" href="#/inicio"><i class="bi bi-box-arrow-up-right me-1"></i>Sitio público</a></li>
                </ul>
                <div class="d-flex flex-wrap align-items-center gap-2">
                    <span class="navbar-text text-white" data-admin-user>
                        <i class="bi bi-person-circle me-1"></i>${escapeHtml(user?.nombre || 'Administrador')}
                        <span class="badge text-bg-warning ms-1">${escapeHtml((user?.roles || []).join(', '))}</span>
                    </span>
                    <button class="btn btn-outline-light" data-action="logout"><i class="bi bi-box-arrow-right me-1"></i>Cerrar sesión</button>
                </div>
            </div>
        </div>
    </nav>`;
};

const publicHeader = () => `
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark sticky-top shadow-sm">
        <div class="container">
            <a class="navbar-brand d-flex align-items-center" href="#/inicio">
                <span class="brand-icon"><i class="bi bi-map-fill"></i></span>CivicaMap
            </a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-label="Abrir menú">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="mainNav">
                <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-1">
                    <li class="nav-item"><a class="nav-link" href="#/mapa"><i class="bi bi-geo-alt me-1"></i>Mapa del coto</a></li>
                    <li class="nav-item"><a class="nav-link" href="#/denuncias"><i class="bi bi-megaphone me-1"></i>Nuevo reporte</a></li>
                    <li class="nav-item"><a class="nav-link" href="#/servicios"><i class="bi bi-grid me-1"></i>Servicios</a></li>
                    ${SessionService.isAdmin() ? `
                        <li class="nav-item"><a class="nav-link" href="#/admin/dashboard"><i class="bi bi-shield-lock me-1"></i>Panel administrativo</a></li>
                        <li class="nav-item ms-lg-2"><button class="btn btn-outline-light" data-action="logout"><i class="bi bi-box-arrow-right me-1"></i>Cerrar sesión</button></li>
                    ` : currentUser ? `
                        <li class="nav-item"><a class="nav-link" href="#/perfil"><i class="bi bi-person me-1"></i>Mi perfil</a></li>
                        <li class="nav-item"><a class="nav-link" href="#/solicitudes"><i class="bi bi-card-checklist me-1"></i>Mis solicitudes</a></li>
                        <li class="nav-item ms-lg-2"><button class="btn btn-outline-light" data-action="logout"><i class="bi bi-box-arrow-right me-1"></i>Cerrar sesión</button></li>
                    ` : `
                        <li class="nav-item ms-lg-2"><a class="btn btn-outline-light" href="#/login">Iniciar sesión</a></li>
                        <li class="nav-item ms-lg-2"><a class="nav-link" href="#/registro">Crear cuenta</a></li>
                    `}
                </ul>
            </div>
        </div>
    </nav>`;

const isAdminArea = (name = route()) => name === 'admin' || name.startsWith('admin/');
    const isStaffArea = (name = route()) => name === 'personal' || name.startsWith('personal/');

    const staffHeader = () => {
        const user = SessionService.getUser();

        return `
        <nav class="navbar navbar-expand-lg navbar-dark bg-dark sticky-top shadow-sm">
            <div class="container">
                <a class="navbar-brand d-flex align-items-center" href="#/personal/reportes">
                    <span class="brand-icon"><i class="bi bi-people-fill"></i></span>CivicaMap <span class="badge text-bg-info ms-2">Personal</span>
                </a>
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-label="Abrir menú">
                    <span class="navbar-toggler-icon"></span>
                </button>
                <div class="collapse navbar-collapse" id="mainNav">
                    <ul class="navbar-nav me-auto align-items-lg-center gap-lg-1">
                        <li class="nav-item"><a class="nav-link${route() === 'personal/reportes' ? ' active' : ''}" href="#/personal/reportes"><i class="bi bi-file-earmark-text me-1"></i>Mis reportes</a></li>
                        <li class="nav-item"><a class="nav-link" href="#/inicio"><i class="bi bi-box-arrow-up-right me-1"></i>Sitio público</a></li>
                    </ul>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <span class="navbar-text text-white"><i class="bi bi-person-circle me-1"></i>${escapeHtml(user?.nombre || 'Personal')}
                            <span class="badge text-bg-info ms-1">${escapeHtml((user?.roles || []).join(', '))}</span></span>
                        <button class="btn btn-outline-light" data-action="logout"><i class="bi bi-box-arrow-right me-1"></i>Cerrar sesión</button>
                    </div>
                </div>
            </div>
        </nav>`;
    };

    const header = () => SessionService.isStaff()
        ? staffHeader()
        : SessionService.isAdmin() && isAdminArea() ? adminHeader() : publicHeader();

const footer = () => `
    <footer class="footer mt-5 py-4">
        <div class="container d-flex flex-wrap justify-content-between gap-2">
            <span><i class="bi bi-map-fill me-2"></i>CivicaMap</span>
            <span class="small">Proyecto académico · ODS 16 · <a class="link-light" href="#/admin/login">Acceso administrativo</a> · <a class="link-light" href="#/personal/login">Acceso de personal</a></span>
        </div>
    </footer>`;

const layout = (content) => {
    app.innerHTML = `${header()}<main>${content}</main>${footer()}`;
    app.querySelector('[data-action="logout"]')?.addEventListener('click', logout);
};

const requestPage = (title, renderer) => async () => {
    layout(`<div class="container py-5">${pageTitle('CivicaMap', title)}<div id="page-content"><p class="text-center text-secondary">Cargando...</p></div></div>`);
    const container = app.querySelector('#page-content');

    try {
        await renderer(container);
    } catch (error) {
        container.innerHTML = alertBox(apiErrorMessage(error));
    }
};

const homePage = () => {
    layout(`
        <section class="hero py-5">
            <div class="container py-5">
                <div class="row align-items-center g-5">
                    <div class="col-lg-7">
                        <span class="badge bg-light text-primary mb-3 px-3 py-2">Participación ciudadana · ODS 16</span>
                        <h1 class="display-4 fw-bold">Reporta, consulta y participa en tu comunidad.</h1>
                        <p class="lead mt-3 mb-4">CivicaMap centraliza reportes ciudadanos y los presenta de forma clara para facilitar la comunicación y la toma de decisiones.</p>
                        <div class="d-flex flex-wrap gap-2">
                            <a href="#/denuncias" class="btn btn-danger btn-lg"><i class="bi bi-megaphone me-2"></i>Realizar denuncia</a>
                            <a href="#/mapa" class="btn btn-light btn-lg"><i class="bi bi-map me-2"></i>Ver mapa del coto</a>
                            <a href="${PUBLIC_APP_URL}" class="btn btn-outline-light btn-lg"><i class="bi bi-building me-2"></i>Apartado público</a>
                        </div>
                    </div>
                    <div class="col-lg-5"><div class="hero-card p-4 shadow-lg">
                        <div class="d-flex align-items-center mb-3"><i class="bi bi-shield-check fs-1 me-3"></i><div><h4 class="mb-0">Tu reporte importa</h4><small>Información organizada para la comunidad</small></div></div>
                        <hr class="border-light opacity-50">
                        <div class="row g-3 text-center"><div class="col-4"><strong class="fs-3 d-block">24/7</strong><small>Acceso</small></div><div class="col-4"><strong class="fs-3 d-block">100%</strong><small>Enfoque ciudadano</small></div><div class="col-4"><strong class="fs-3 d-block"><i class="bi bi-eye-slash"></i></strong><small>Privacidad</small></div></div>
                    </div></div>
                </div>
            </div>
        </section>
        <section class="container py-5">
            <div class="text-center mb-5"><h2 class="section-title">Todo en un solo lugar</h2><p class="text-secondary">Consulta la información de la comunidad y participa.</p></div>
            <div class="row g-4">
                <div class="col-md-4"><div class="card shadow-sm h-100 p-4"><div class="feature-icon bg-primary-subtle text-primary mb-3"><i class="bi bi-map"></i></div><h4>Mapa del coto</h4><p class="text-secondary">Consulta las calles delimitadas y los reportes de la zona.</p><a href="#/mapa" class="btn btn-outline-primary mt-auto">Ver mapa</a></div></div>
                <div class="col-md-4"><div class="card shadow-sm h-100 p-4"><div class="feature-icon bg-danger-subtle text-danger mb-3"><i class="bi bi-megaphone"></i></div><h4>Denuncias</h4><p class="text-secondary">Envía información sobre situaciones de interés comunitario.</p><a href="#/denuncias" class="btn btn-outline-danger mt-auto">Reportar</a></div></div>
                <div class="col-md-4"><div class="card shadow-sm h-100 p-4"><div class="feature-icon bg-success-subtle text-success mb-3"><i class="bi bi-buildings"></i></div><h4>Servicios</h4><p class="text-secondary">Consulta servicios y envía solicitudes a la comunidad.</p><a href="#/servicios" class="btn btn-outline-success mt-auto">Consultar</a></div></div>
            </div>
        </section>`);
};

const reportCard = (report, admin = false, staff = false) => {
    const category = report.categoria?.nombre || 'Sin categoría';
    const author = report.anonimizado ? 'Anónimo' : (report.usuario?.nombre || 'No disponible');
    const image = report.evidencias?.[0]?.url;
    const coordinates = [report.latitud_aprox, report.longitud_aprox].filter((value) => value !== null && value !== undefined && value !== '').join(', ');

    const routePrefix = admin ? 'admin/' : staff ? 'personal/' : '';

    return `<a class="resource-card-link" href="#/${routePrefix}reportes/${encodeURIComponent(report.id_reporte)}" aria-label="Ver detalle del reporte ${escapeHtml(report.id_reporte)}">
        <article class="card resource-card shadow-sm h-100">
            <img class="resource-card-image" data-fallback src="${escapeHtml(image || IMAGE_PLACEHOLDER)}" alt="${image ? `Evidencia del reporte ${escapeHtml(report.id_reporte)}` : 'Imagen no disponible'}" loading="lazy">
            <div class="card-body d-flex flex-column">
                <div class="d-flex justify-content-between gap-2 mb-2">
                    <span class="badge text-bg-primary">${escapeHtml(category)}</span>
                    <span class="badge text-bg-light">${escapeHtml(report.estado || 'Sin estado')}</span>
                </div>
                <h2 class="h5">${escapeHtml(report.descripcion || `Reporte #${report.id_reporte}`)}</h2>
                <div class="small text-secondary mt-auto">
                    <div><i class="bi bi-person me-1"></i>${escapeHtml(author)}</div>
                    ${coordinates ? `<div><i class="bi bi-geo-alt me-1"></i>${escapeHtml(coordinates)}</div>` : ''}
                    <div><i class="bi bi-calendar me-1"></i>${escapeHtml(report.fecha_reporte || 'Fecha no disponible')}</div>
                </div>
                <span class="resource-card-action mt-3">Ver detalles <i class="bi bi-arrow-right"></i></span>
            </div>
        </article>
    </a>`;
};

const reportsView = async (admin = false) => {
    const scope = admin ? 'admin' : 'public';
    layout(`<div class="container py-5">${admin
        ? pageTitle('Panel administrativo', 'Gestión de reportes', 'Reportes consultados con tu token de administrador.')
        : pageTitle('CivicaMap', 'Reportes ciudadanos', 'Consulta reportes de tu comunidad.')}<div id="page-content">${loadingIndicator('Cargando reportes...')}</div></div>`);
    const container = app.querySelector('#page-content');

    try {
        const reports = await RecursosService.getRecursos(scope);
        let categories = [];
        try {
            categories = (await RecursosService.getCategorias(scope)) || [];
        } catch (error) {
            console.error('No se pudieron cargar las categorías de reportes.', error);
        }

        if (!reports.length) {
            container.innerHTML = `<div class="empty-state"><i class="bi bi-inbox"></i><h2 class="h4">Aún no hay reportes</h2><p class="text-secondary mb-0">Cuando se registre un reporte, aparecerá aquí.</p></div>`;
            return;
        }

        container.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <p class="text-secondary mb-0">${admin ? 'Datos protegidos por auth:sanctum.' : 'Reportes consultados desde la API.'}</p>
                <select id="category-filter" class="form-select w-auto" aria-label="Filtrar por categoría">
                    <option value="">Todas las categorías</option>
                    ${categories.map((category) => `<option value="${escapeHtml(category.id_categoria)}">${escapeHtml(category.nombre)}</option>`).join('')}
                </select>
            </div>
            <div id="report-list" class="row g-4"></div>`;

        const list = container.querySelector('#report-list');
        const filter = container.querySelector('#category-filter');
        const renderReports = () => {
            const filtered = reports.filter((report) => !filter.value || String(report.id_categoria) === filter.value);
            list.innerHTML = filtered.length
                ? filtered.map((report) => `<div class="col-sm-6 col-xl-4">${reportCard(report, admin)}</div>`).join('')
                : '<div class="col-12"><div class="empty-state"><p class="text-secondary mb-0">No hay reportes en esta categoría.</p></div></div>';
            bindImageFallbacks(list);
        };

        filter.addEventListener('change', renderReports);
        renderReports();
    } catch (error) {
        container.innerHTML = alertBox(apiErrorMessage(error));
    }
};

const PILOT_ROAD_IDS = [176845835, 176845846];
const PILOT_ROAD_CENTER = { lat: 20.749746, lon: -103.441583 };
const PILOT_ROADS_CACHE_KEY = 'civicamap_pilot_roads';
const PENDING_LOCATION_KEY = 'civicamap_pending_report_location';
const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';
const CATEGORY_COLORS = ['#d9485f', '#e58a1f', '#2878b5', '#2f855a', '#805ad5', '#b83280', '#718096'];

const categoryColor = (report) => {
    const key = String(report.id_categoria ?? report.categoria?.nombre ?? 'sin-categoria');
    let hash = 0;
    for (const character of key) hash = (hash * 31 + character.charCodeAt(0)) | 0;
    return CATEGORY_COLORS[Math.abs(hash) % CATEGORY_COLORS.length];
};

const fetchJsonWithTimeout = async (url, timeoutMs = 4500) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`El servicio de mapas respondió HTTP ${response.status}.`);
        return await response.json();
    } finally {
        window.clearTimeout(timeout);
    }
};

const fetchTextWithTimeout = async (url, timeoutMs = 10000) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`OpenStreetMap respondió HTTP ${response.status}.`);
        return await response.text();
    } finally {
        window.clearTimeout(timeout);
    }
};

const loadPilotRoadsFromOsmMap = async () => {
    const radius = 0.0045;
    const bbox = [
        PILOT_ROAD_CENTER.lon - radius,
        PILOT_ROAD_CENTER.lat - radius,
        PILOT_ROAD_CENTER.lon + radius,
        PILOT_ROAD_CENTER.lat + radius,
    ].join(',');
    const source = await fetchTextWithTimeout(`https://api.openstreetmap.org/api/0.6/map?bbox=${bbox}`);
    const document = new DOMParser().parseFromString(source, 'application/xml');
    if (document.querySelector('parsererror')) throw new Error('OpenStreetMap devolvió datos de mapa no válidos.');

    const nodeCoordinates = new Map([...document.querySelectorAll('node')].map((node) => [
        node.getAttribute('id'),
        [Number(node.getAttribute('lat')), Number(node.getAttribute('lon'))],
    ]));
    const ways = [...document.querySelectorAll('way')].map((way) => {
        const tags = [...way.querySelectorAll('tag')];
        const name = tags.find((tag) => tag.getAttribute('k') === 'name')?.getAttribute('v');
        const geometry = [...way.querySelectorAll('nd')]
            .map((node) => nodeCoordinates.get(node.getAttribute('ref')))
            .filter((point) => point && point.every(Number.isFinite));
        return { id: Number(way.getAttribute('id')), name, geometry };
    }).filter((way) => way.geometry.length > 1);
    const selected = PILOT_ROAD_IDS.map((id) => ways.find((way) => way.id === id));

    if (selected.some((road) => !road)) {
        throw new Error('OpenStreetMap no devolvió las calles principales del coto.');
    }

    const centerOf = (geometry) => ({
        lat: geometry.reduce((sum, point) => sum + point[0], 0) / geometry.length,
        lon: geometry.reduce((sum, point) => sum + point[1], 0) / geometry.length,
    });
    const target = centerOf(selected[0].geometry);
    const sur2Roads = ways.filter((way) => way.name === 'Calle Rinconada Sur 2');
    const nearbySur2 = sur2Roads.sort((a, b) => {
        const aCenter = centerOf(a.geometry);
        const bCenter = centerOf(b.geometry);
        return Math.hypot(aCenter.lat - target.lat, aCenter.lon - target.lon) -
            Math.hypot(bCenter.lat - target.lat, bCenter.lon - target.lon);
    })[0];

    if (!nearbySur2) throw new Error('OpenStreetMap no encontró Calle Rinconada Sur 2 cerca del coto.');
    return [...selected, nearbySur2].map((road) => ({
        id: road.id,
        name: road.name || 'Calle de la zona piloto',
        geometry: road.geometry,
    }));
};

const loadPilotRoads = async () => {
    try {
        const cached = JSON.parse(sessionStorage.getItem(PILOT_ROADS_CACHE_KEY) || 'null');
        if (cached?.savedAt && Date.now() - cached.savedAt < 6 * 60 * 60 * 1000 &&
            Array.isArray(cached.roads) && cached.roads.length === 3 &&
            cached.roads.every((road) => Array.isArray(road.geometry) && road.geometry.length > 1)) {
            return cached.roads;
        }
    } catch (error) {
        console.warn('No se pudo leer la delimitación guardada del mapa.', error);
    }

    const query = `[out:json][timeout:10];(way(${PILOT_ROAD_IDS[0]});way(${PILOT_ROAD_IDS[1]});way["name"="Calle Rinconada Sur 2"](around:500,${PILOT_ROAD_CENTER.lat},${PILOT_ROAD_CENTER.lon}););out geom;`;
    let roads;

    try {
        const data = await fetchJsonWithTimeout(`${OVERPASS_ENDPOINT}?data=${encodeURIComponent(query)}`);
        const ways = (data.elements || []).filter((element) =>
            element.type === 'way' && Array.isArray(element.geometry) && element.geometry.length > 1
        );
        const selected = PILOT_ROAD_IDS.map((id) => ways.find((way) => way.id === id));
        const rinconadaSur2 = ways.find((way) =>
            way.tags?.name === 'Calle Rinconada Sur 2' && !PILOT_ROAD_IDS.includes(way.id)
        );
        const overpassRoads = [...selected, rinconadaSur2];

        if (overpassRoads.some((road) => !road)) {
            throw new Error('OpenStreetMap no devolvió las tres calles que delimitan el coto.');
        }

        roads = overpassRoads.map((road) => ({
            id: road.id,
            name: road.tags?.name || 'Calle de la zona piloto',
            geometry: road.geometry.map(({ lat, lon }) => [lat, lon]),
        }));
    } catch (overpassError) {
        try {
            roads = await loadPilotRoadsFromOsmMap();
        } catch (osmError) {
            throw new Error(`${overpassError.message} Respaldo de OpenStreetMap: ${osmError.message}`);
        }
    }

    sessionStorage.setItem(PILOT_ROADS_CACHE_KEY, JSON.stringify({
        savedAt: Date.now(),
        roads,
    }));
    return roads;
};

const createGeomaskedLocation = (point, bounds) => {
    for (let attempt = 0; attempt < 12; attempt += 1) {
        const distance = 40 * Math.sqrt(Math.random());
        const bearing = Math.random() * Math.PI * 2;
        const latitude = point.lat + (distance * Math.cos(bearing)) / 111320;
        const longitude = point.lng + (distance * Math.sin(bearing)) / (111320 * Math.cos(point.lat * Math.PI / 180));
        if (bounds.contains([latitude, longitude])) return { lat: latitude, lng: longitude };
    }

    return { lat: point.lat, lng: point.lng };
};

const cotoMapView = async () => {
    layout(`<div class="container py-5">
        ${pageTitle('Zona piloto', 'Mapa del coto', 'Calles y reportes ciudadanos de la zona vecinal.')}
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <p class="text-secondary mb-0">Delimitación basada en calles de OpenStreetMap.</p>
            <div class="d-flex flex-wrap gap-2">
                <button id="pick-report-location" class="btn btn-danger" type="button"><i class="bi bi-geo-alt me-1"></i>Ubicar reporte</button>
                <a class="btn btn-outline-primary" href="#/denuncias"><i class="bi bi-megaphone me-1"></i>Nuevo reporte</a>
            </div>
        </div>
        <div id="map-status" aria-live="polite"></div>
        <div id="coto-map" class="pilot-map shadow-sm" role="application" aria-label="Mapa del coto y sus reportes"></div>
        <div id="map-legend" class="map-legend mt-3" aria-label="Leyenda de categorías"></div>
        <section class="mt-4"><h2 class="h4">Reportes dentro del coto</h2><div id="map-report-list">${loadingIndicator('Cargando reportes...')}</div></section>
    </div>`);

    const mapElement = app.querySelector('#coto-map');
    const status = app.querySelector('#map-status');
    const legend = app.querySelector('#map-legend');
    const reportList = app.querySelector('#map-report-list');
    const pickButton = app.querySelector('#pick-report-location');

    if (!window.L) {
        status.innerHTML = alertBox('No se pudo cargar Leaflet. Revisa tu conexión a Internet y vuelve a cargar la página.');
        reportList.innerHTML = '';
        return;
    }

    const map = window.L.map(mapElement, { zoomControl: true, maxZoom: 19 })
        .setView([PILOT_ROAD_CENTER.lat, PILOT_ROAD_CENTER.lon], 16);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const roadsLayer = window.L.layerGroup().addTo(map);
    const reportsLayer = window.L.layerGroup().addTo(map);
    let roadBounds = null;
    let selectingLocation = false;
    let selectedMarker = null;
    let privacyRadius = null;

    pickButton.addEventListener('click', () => {
        if (!roadBounds) {
            status.innerHTML = alertBox('Espera a que cargue la delimitación del coto antes de elegir una ubicación.', 'warning');
            return;
        }

        selectingLocation = !selectingLocation;
        pickButton.classList.toggle('active', selectingLocation);
        pickButton.innerHTML = selectingLocation
            ? '<i class="bi bi-x-circle me-1"></i>Cancelar ubicación'
            : '<i class="bi bi-geo-alt me-1"></i>Ubicar reporte';
        status.innerHTML = selectingLocation
            ? alertBox('Haz clic dentro de la zona del coto para elegir la ubicación. Se aplicará un difuminado de privacidad de hasta 40 m.', 'info')
            : '';
    });

    map.on('click', (event) => {
        if (!selectingLocation || !roadBounds) return;
        if (!roadBounds.contains(event.latlng)) {
            status.innerHTML = alertBox('Selecciona un punto dentro de la zona delimitada del coto.', 'warning');
            return;
        }

        const privateLocation = createGeomaskedLocation(event.latlng, roadBounds);
        sessionStorage.setItem(PENDING_LOCATION_KEY, JSON.stringify(privateLocation));
        if (selectedMarker) reportsLayer.removeLayer(selectedMarker);
        if (privacyRadius) reportsLayer.removeLayer(privacyRadius);
        privacyRadius = window.L.circle(event.latlng, {
            radius: 40,
            color: '#0d6efd',
            weight: 1,
            fillColor: '#0d6efd',
            fillOpacity: 0.12,
        }).addTo(reportsLayer);
        selectedMarker = window.L.circleMarker(event.latlng, {
            radius: 7,
            color: '#fff',
            weight: 2,
            fillColor: '#0d6efd',
            fillOpacity: 1,
        }).bindPopup('Ubicación seleccionada').addTo(reportsLayer);
        selectingLocation = false;
        pickButton.classList.remove('active');
        pickButton.innerHTML = '<i class="bi bi-geo-alt me-1"></i>Ubicar reporte';
        status.innerHTML = `<div class="alert alert-success" role="status">Ubicación seleccionada con un radio de privacidad de 40 m. <a href="#/denuncias" class="alert-link">Continuar al formulario</a></div>`;
    });

    try {
        const roads = await loadPilotRoads();
        roadBounds = window.L.latLngBounds([]);
        roads.forEach((road) => {
            const line = window.L.polyline(road.geometry, {
                color: '#2B6CB0',
                weight: 5,
                opacity: 0.9,
            }).bindTooltip(escapeHtml(road.name));
            roadsLayer.addLayer(line);
            roadBounds.extend(line.getBounds());
        });

        map.invalidateSize();
        map.fitBounds(roadBounds, { padding: [30, 30], animate: false });
        const cotoZoom = map.getZoom();
        map.setMinZoom(cotoZoom);
        map.setZoom(cotoZoom, { animate: false });
        map.setMaxBounds(roadBounds);
        map.options.maxBoundsViscosity = 1;
        map.removeControl(map.zoomControl);
        map.addControl(window.L.control.zoom());
    } catch (error) {
        status.innerHTML = `${alertBox(`No fue posible cargar la delimitación de la zona piloto: ${error.message}`)}<button id="retry-pilot-map" class="btn btn-outline-primary mb-3" type="button">Reintentar mapa</button>`;
        app.querySelector('#retry-pilot-map')?.addEventListener('click', () => cotoMapView());
    }

    try {
        const reports = await RecursosService.getRecursos();
        const inZoneReports = roadBounds
            ? reports.filter((report) => {
                const latitude = Number(report.latitud_aprox);
                const longitude = Number(report.longitud_aprox);
                return Number.isFinite(latitude) && Number.isFinite(longitude) &&
                    roadBounds.contains([latitude, longitude]);
            })
            : [];
        const categoryByColor = new Map();

        inZoneReports.forEach((report) => {
            const color = categoryColor(report);
            const category = report.categoria?.nombre || 'Sin categoría';
            categoryByColor.set(color, category);
            const marker = window.L.circleMarker(
                [Number(report.latitud_aprox), Number(report.longitud_aprox)],
                { radius: 8, color: '#fff', weight: 2, fillColor: color, fillOpacity: 0.95 }
            );
            const reportId = encodeURIComponent(report.id_reporte);
            marker.bindPopup(`<strong>${escapeHtml(category)}</strong><br>${escapeHtml(report.descripcion || 'Sin descripción')}<br><a href="#/reportes/${reportId}">Ver reporte</a>`);
            reportsLayer.addLayer(marker);
        });

        legend.innerHTML = [...categoryByColor.entries()].map(([color, category]) =>
            `<span class="map-legend-item"><span class="map-legend-dot" style="background:${color}"></span>${escapeHtml(category)}</span>`
        ).join('');
        reportList.innerHTML = inZoneReports.length
            ? `<div class="row g-4">${inZoneReports.map((report) => `<div class="col-sm-6 col-xl-4">${reportCard(report)}</div>`).join('')}</div>`
            : '<div class="empty-state"><i class="bi bi-inbox"></i><h3 class="h5">No hay reportes registrados dentro del coto</h3><p class="text-secondary mb-0">Los reportes aparecerán aquí y en el mapa cuando se registren.</p></div>';
        bindImageFallbacks(reportList);
    } catch (error) {
        reportList.innerHTML = alertBox(apiErrorMessage(error));
    }
};

const resourceDetailPage = async (id, scope = 'public') => {
    const backRoute = scope === 'admin'
        ? '#/admin/reportes'
        : scope === 'staff' ? '#/personal/reportes' : '#/mapa';
    layout(`<div class="container py-5"><a href="${backRoute}" class="btn btn-link px-0 mb-3"><i class="bi bi-arrow-left me-1"></i>Volver a reportes</a><div id="page-content">${loadingIndicator('Cargando detalle del reporte...')}</div></div>`);
    const container = app.querySelector('#page-content');

    try {
        const report = await RecursosService.getRecursoById(id, scope);
        const category = report.categoria?.nombre || 'Sin categoría';
        const author = report.anonimizado ? 'Anónimo' : (report.usuario?.nombre || 'No disponible');
        const coordinates = [report.latitud_aprox, report.longitud_aprox].filter((value) => value !== null && value !== undefined && value !== '').join(', ');
        const evidences = report.evidencias || [];
        const gallery = evidences.length
            ? evidences.map((evidence, index) => {
                const imageUrl = evidence.url || evidence.ruta_archivo || IMAGE_PLACEHOLDER;
                return `<a class="detail-gallery-item" href="${escapeHtml(imageUrl)}" target="_blank" rel="noopener noreferrer">
                    <img data-fallback src="${escapeHtml(imageUrl)}" alt="Evidencia ${index + 1} del reporte" loading="lazy">
                    <span>${escapeHtml(evidence.tipo_archivo || `Imagen ${index + 1}`)}</span>
                </a>`;
            }).join('')
            : `<img class="detail-main-image" data-fallback src="${IMAGE_PLACEHOLDER}" alt="Imagen no disponible">`;

        container.innerHTML = `
            <article class="detail-view">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <span class="badge text-bg-primary">${escapeHtml(category)}</span>
                    <span class="badge text-bg-light">${escapeHtml(report.estado || 'Sin estado')}</span>
                </div>
                <h1 class="h2 mb-3">Reporte #${escapeHtml(report.id_reporte || id)}</h1>
                ${evidences.length ? `<div class="detail-gallery mb-4">${gallery}</div>` : `<div class="mb-4">${gallery}</div>`}
                <section class="card shadow-sm p-4">
                    <h2 class="h5">Descripción</h2>
                    <p class="mb-4">${escapeHtml(report.descripcion || 'Sin descripción disponible.')}</p>
                    <h2 class="h5">Información del reporte</h2>
                    <dl class="detail-metadata mb-0">
                        <div><dt>Categoría</dt><dd>${escapeHtml(category)}</dd></div>
                        ${report.categoria?.descripcion ? `<div><dt>Descripción de categoría</dt><dd>${escapeHtml(report.categoria.descripcion)}</dd></div>` : ''}
                        <div><dt>Estado</dt><dd>${escapeHtml(report.estado || 'Sin estado')}</dd></div>
                        <div><dt>Fecha</dt><dd>${escapeHtml(report.fecha_reporte || 'Fecha no disponible')}</dd></div>
                        <div><dt>Reportado por</dt><dd>${escapeHtml(author)}</dd></div>
                        ${coordinates ? `<div><dt>Coordenadas aproximadas</dt><dd>${escapeHtml(coordinates)}</dd></div>` : ''}
                        <div><dt>Evidencias</dt><dd>${evidences.length}</dd></div>
                    </dl>
                </section>
            </article>`;
        bindImageFallbacks(container);
    } catch (error) {
        container.innerHTML = alertBox(apiErrorMessage(error));
    }
};

const categoriesOptions = (categories) => categories.map((category) =>
    `<option value="${escapeHtml(category.id_categoria)}">${escapeHtml(category.nombre)}</option>`
).join('');

const reportFormPage = async () => {
    if (!currentUser) {
        layout(`<div class="container py-5"><div class="auth-card">${pageTitle('Nuevo reporte', 'Inicia sesión para reportar', 'El backend requiere identificar al usuario que registra el reporte.')}<div class="card shadow-sm p-4 text-center"><a class="btn btn-primary" href="#/login">Iniciar sesión</a></div></div></div>`);
        return;
    }

    layout(`<div class="container py-5"><div class="row justify-content-center"><div class="col-xl-9">${pageTitle('Nuevo reporte', 'Realizar una denuncia', 'Completa la información del caso. Evita incluir datos personales innecesarios.')}<div id="form-alert"></div><div class="card shadow-sm p-4 p-lg-5"><form id="report-form" novalidate>
        <div class="row g-3">
            <div class="col-md-6"><label for="id_categoria" class="form-label fw-semibold">Categoría</label><select id="id_categoria" name="id_categoria" class="form-select" required><option value="">Cargando categorías...</option></select></div>
            <div class="col-md-6"><label for="estado" class="form-label fw-semibold">Estado</label><input id="estado" class="form-control" value="Recibido" readonly></div>
            <div class="col-12"><label for="descripcion" class="form-label fw-semibold">Descripción</label><textarea id="descripcion" name="descripcion" class="form-control" rows="5" minlength="5" maxlength="2000" required placeholder="Describe la situación de manera clara y objetiva..."></textarea></div>
            <div class="col-md-6"><label for="latitud_aprox" class="form-label fw-semibold">Latitud aproximada (opcional)</label><input id="latitud_aprox" name="latitud_aprox" type="number" step="any" min="-90" max="90" class="form-control" placeholder="Ej. 20.6597"></div>
            <div class="col-md-6"><label for="longitud_aprox" class="form-label fw-semibold">Longitud aproximada (opcional)</label><input id="longitud_aprox" name="longitud_aprox" type="number" step="any" min="-180" max="180" class="form-control" placeholder="Ej. -103.3496"></div>
            <div class="col-12"><a href="#/mapa" class="btn btn-outline-primary"><i class="bi bi-map me-1"></i>Elegir ubicación en el mapa del coto</a><div id="selected-location-notice" class="form-text mt-2"></div></div>
            <div class="col-12"><label for="fecha_reporte" class="form-label fw-semibold">Fecha y hora</label><input id="fecha_reporte" name="fecha_reporte" type="datetime-local" class="form-control" required></div>
            <div class="col-12"><div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="anonimizado" name="anonimizado" checked><label class="form-check-label" for="anonimizado"><strong>Tratar el reporte como anónimo</strong><br><small class="text-secondary">La interfaz no mostrará públicamente tu identidad.</small></label></div></div>
            <div class="col-12"><label for="evidencia" class="form-label fw-semibold">Evidencia (opcional)</label><input id="evidencia" name="evidencia" class="form-control" type="file" accept="image/jpeg,image/png,image/webp"><div class="form-text">JPG, PNG o WebP; máximo 2 MB.</div></div>
            <div class="col-12 d-flex justify-content-end gap-2 mt-4"><a href="#/inicio" class="btn btn-light">Cancelar</a><button type="submit" class="btn btn-danger"><i class="bi bi-send me-2"></i>Enviar reporte</button></div>
        </div></form></div></div></div></div>`);

    const form = app.querySelector('#report-form');
    const alert = app.querySelector('#form-alert');
    const categorySelect = form.elements.id_categoria;
    try {
        const selectedLocation = JSON.parse(sessionStorage.getItem(PENDING_LOCATION_KEY) || 'null');
        if (Number.isFinite(selectedLocation?.lat) && Number.isFinite(selectedLocation?.lng) &&
            Math.abs(selectedLocation.lat) <= 90 && Math.abs(selectedLocation.lng) <= 180) {
            form.elements.latitud_aprox.value = selectedLocation.lat.toFixed(7);
            form.elements.longitud_aprox.value = selectedLocation.lng.toFixed(7);
            app.querySelector('#selected-location-notice').textContent =
                'Se aplicó un difuminado de privacidad de hasta 40 m a la ubicación elegida.';
        }
    } catch (error) {
        console.warn('No se pudo recuperar la ubicación elegida en el mapa.', error);
    }

    try {
        const response = await API.get('/categorias');
        const categories = (envelopeData(response) || []).filter((category) => category.estado !== false && category.estado !== 0);
        categorySelect.innerHTML = `<option value="">Selecciona una categoría</option>${categoriesOptions(categories)}`;
    } catch (error) {
        categorySelect.innerHTML = '<option value="">No se pudieron cargar las categorías</option>';
        alert.innerHTML = alertBox(apiErrorMessage(error));
    }

    form.elements.fecha_reporte.value = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        alert.innerHTML = '';
        const payload = {
            id_usuario: currentUser.id,
            id_categoria: Number(form.elements.id_categoria.value),
            descripcion: form.elements.descripcion.value.trim(),
            latitud_aprox: form.elements.latitud_aprox.value || null,
            longitud_aprox: form.elements.longitud_aprox.value || null,
            fecha_reporte: new Date(form.elements.fecha_reporte.value).toISOString(),
            estado: 'Recibido',
            anonimizado: form.elements.anonimizado.checked,
        };

        try {
            const response = await API.post('/reportes', payload);
            const report = envelopeData(response);
            const image = form.elements.evidencia.files[0];

            if (image && report?.id_reporte) {
                const evidence = new FormData();
                evidence.append('id_reporte', report.id_reporte);
                evidence.append('archivo', image);
                try {
                    await API.post('/evidencias', evidence);
                } catch (error) {
                    alert.innerHTML = alertBox(`El reporte se guardó, pero no se pudo subir la evidencia. ${apiErrorMessage(error)}`, 'warning');
                    button.disabled = false;
                    return;
                }
            }

            alert.innerHTML = alertBox('Reporte enviado correctamente.', 'success');
            sessionStorage.removeItem(PENDING_LOCATION_KEY);
            form.reset();
            navigate('mapa');
        } catch (error) {
            alert.innerHTML = alertBox(apiErrorMessage(error));
        } finally {
            button.disabled = false;
        }
    });
};

const servicesPage = requestPage('Servicios comunitarios', async (container) => {
    const response = await API.get('/client/catalogo');
    const services = envelopeData(response) || [];

    container.innerHTML = services.length ? `<div class="row g-4">
        ${services.map((service) => `<div class="col-md-6 col-xl-4"><article class="card shadow-sm h-100 p-4">
            <div class="feature-icon bg-success-subtle text-success mb-3"><i class="bi bi-buildings"></i></div>
            <span class="small text-uppercase text-secondary fw-semibold">${escapeHtml(service.tipo || 'Servicio')}</span>
            <h4 class="mt-1">${escapeHtml(service.nombre)}</h4><p class="text-secondary">${escapeHtml(service.descripcion || 'Sin descripción disponible.')}</p>
            <p class="fw-semibold">${Number(service.costo || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })}</p>
            <button class="btn btn-outline-success mt-auto" data-request-service="${escapeHtml(service.id)}">Solicitar servicio</button>
        </article></div>`).join('')}
    </div>` : '<p class="text-secondary">No hay servicios disponibles en este momento.</p>';

    container.querySelectorAll('[data-request-service]').forEach((button) => {
        button.addEventListener('click', async () => {
            if (!currentUser) {
                navigate('login');
                return;
            }

            button.disabled = true;
            try {
                await API.post('/client/mis-registros', {
                    servicios: [{ id_servicio: Number(button.dataset.requestService), cantidad: 1 }],
                });
                button.textContent = 'Solicitud enviada';
                button.classList.replace('btn-outline-success', 'btn-success');
            } catch (error) {
                window.alert(apiErrorMessage(error));
                button.disabled = false;
            }
        });
    });
});

const authPage = (register = false) => {
    const flash = register ? null : SessionService.consumeFlash();
    const title = register ? 'Crear cuenta' : 'Iniciar sesión';
    const fields = register ? `
        <div class="mb-3"><label for="nombre" class="form-label fw-semibold">Nombre</label><input id="nombre" name="nombre" type="text" class="form-control" maxlength="100" autocomplete="name" required></div>
        <div class="mb-3"><label for="correo" class="form-label fw-semibold">Correo electrónico</label><input id="correo" name="correo" type="email" class="form-control" maxlength="150" autocomplete="email" required></div>
        <div class="mb-3"><label for="password" class="form-label fw-semibold">Contraseña (mínimo 8 caracteres)</label><input id="password" name="password" type="password" class="form-control" minlength="8" maxlength="100" autocomplete="new-password" required></div>
        <div class="mb-4"><label for="password_confirmation" class="form-label fw-semibold">Confirmar contraseña</label><input id="password_confirmation" name="password_confirmation" type="password" class="form-control" minlength="8" autocomplete="new-password" required></div>
    ` : `
        <div class="mb-3"><label for="correo" class="form-label fw-semibold">Correo electrónico</label><input id="correo" name="correo" type="email" class="form-control form-control-lg" autocomplete="email" required></div>
        <div class="mb-4"><label for="password" class="form-label fw-semibold">Contraseña</label><input id="password" name="password" type="password" class="form-control form-control-lg" autocomplete="current-password" required></div>
    `;

    layout(`<div class="container py-5"><div class="auth-card"><div class="card shadow-sm p-4 p-lg-5">
        ${pageTitle(register ? 'Registro' : 'Cuenta', title, register ? 'Regístrate para participar en CivicaMap.' : 'Accede a tu cuenta de CivicaMap.')}
        <div id="auth-alert">${flash ? alertBox(flash.message, flash.type) : ''}</div><form id="auth-form">${fields}
            ${register ? '<div class="form-check mb-4"><input class="form-check-input" type="checkbox" id="privacy" required><label class="form-check-label" for="privacy">Acepto el uso responsable de la plataforma.</label></div>' : ''}
            <button type="submit" class="btn ${register ? 'btn-success' : 'btn-primary'} btn-lg w-100">${register ? 'Crear cuenta' : 'Iniciar sesión'}</button>
        </form>
        ${register ? '' : `
            <div class="mt-4">
                <p class="text-secondary text-center mb-2">¿Ingresas como administrador o personal?</p>
                <div class="d-grid d-sm-flex gap-2">
                    <a class="btn btn-outline-dark flex-fill" href="#/admin/login"><i class="bi bi-shield-lock me-1"></i>Iniciar sesión como admin</a>
                    <a class="btn btn-outline-info flex-fill" href="#/personal/login"><i class="bi bi-people me-1"></i>Iniciar sesión como personal</a>
                </div>
            </div>
        `}
        <div class="text-center mt-4">${register ? '¿Ya tienes cuenta?' : '¿No tienes cuenta?'} <a href="#/${register ? 'login' : 'registro'}">${register ? 'Iniciar sesión' : 'Crear una cuenta'}</a></div>
    </div></div></div>`);

    app.querySelector('#auth-form').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        if (!form.reportValidity()) return;
        const button = form.querySelector('button[type="submit"]');
        const alert = app.querySelector('#auth-alert');
        button.disabled = true;
        alert.innerHTML = '';

        try {
            if (register && form.elements.password.value !== form.elements.password_confirmation.value) {
                throw new Error('Las contraseñas no coinciden.');
            }

            const endpoint = register ? '/client/register' : '/client/login';
            const response = await API.post(endpoint, {
                ...(register ? { nombre: form.elements.nombre.value.trim() } : {}),
                correo: form.elements.correo.value.trim(),
                password: form.elements.password.value,
            });

            if (register) {
                alert.innerHTML = alertBox('Cuenta creada. Ya puedes iniciar sesión.', 'success');
                form.reset();
                return;
            }

            const data = envelopeData(response);
            SessionService.save(data);
            syncCurrentUser();
            navigate('perfil');
        } catch (error) {
            alert.innerHTML = alertBox(apiErrorMessage(error));
        } finally {
            button.disabled = false;
        }
    });
};

const profilePage = async () => {
    if (!currentUser) {
        navigate('login');
        return;
    }

    layout(`<div class="container py-5"><div class="row justify-content-center"><div class="col-lg-8">
        ${pageTitle('Cuenta', 'Mi perfil', 'Consulta y actualiza tus datos.')}
        <div id="profile-alert"></div><div class="card shadow-sm p-4 p-lg-5"><form id="profile-form">
            <div class="mb-3"><label for="nombre" class="form-label fw-semibold">Nombre</label><input id="nombre" name="nombre" class="form-control" maxlength="100" required></div>
            <div class="mb-3"><label for="correo" class="form-label fw-semibold">Correo electrónico</label><input id="correo" name="correo" type="email" class="form-control" maxlength="150" required></div>
            <div class="mb-4"><label for="password" class="form-label fw-semibold">Nueva contraseña (opcional)</label><input id="password" name="password" type="password" class="form-control" minlength="8" maxlength="100" autocomplete="new-password"></div>
            <button class="btn btn-primary" type="submit">Guardar cambios</button>
        </form></div>
    </div></div></div>`);

    const form = app.querySelector('#profile-form');
    const alert = app.querySelector('#profile-alert');

    try {
        const response = await API.get('/client/perfil');
        currentUser = envelopeData(response);
        SessionService.updateUser(currentUser);
        form.elements.nombre.value = currentUser.nombre || '';
        form.elements.correo.value = currentUser.correo || '';
    } catch (error) {
        alert.innerHTML = alertBox(apiErrorMessage(error));
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const payload = {
            nombre: form.elements.nombre.value.trim(),
            correo: form.elements.correo.value.trim(),
        };
        if (form.elements.password.value) payload.password = form.elements.password.value;

        try {
            const response = await API.patch('/client/perfil', payload);
            currentUser = envelopeData(response);
            SessionService.updateUser(currentUser);
            form.elements.password.value = '';
            alert.innerHTML = alertBox('Perfil actualizado correctamente.', 'success');
        } catch (error) {
            alert.innerHTML = alertBox(apiErrorMessage(error));
        }
    });
};

const requestsPage = requestPage('Mis solicitudes', async (container) => {
    if (!currentUser) {
        navigate('login');
        return;
    }
    const response = await API.get('/client/mis-registros');
    const requests = envelopeData(response) || [];

    container.innerHTML = requests.length ? `<div class="row g-4">${requests.map((request) => `
        <div class="col-12"><article class="card shadow-sm p-4">
            <div class="d-flex flex-wrap justify-content-between gap-2"><h2 class="h5">Solicitud #${escapeHtml(request.id)}</h2><span class="badge text-bg-secondary">${escapeHtml(request.estado)}</span></div>
            <p class="small text-secondary">${escapeHtml(request.fecha_solicitud || '')}</p>
            <ul class="mb-3">${(request.detalles || []).map((detail) => `<li>${escapeHtml(detail.servicio || 'Servicio')} × ${escapeHtml(detail.cantidad)} — ${Number(detail.subtotal || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })}</li>`).join('')}</ul>
            ${request.observaciones ? `<p>${escapeHtml(request.observaciones)}</p>` : ''}
            <p class="fw-semibold">Total: ${Number(request.total || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })}</p>
            ${String(request.estado).toLowerCase().includes('pendiente') ? `<button class="btn btn-outline-danger align-self-start" data-cancel-request="${escapeHtml(request.id)}">Cancelar solicitud</button>` : ''}
        </article></div>`).join('')}</div>` : '<div class="card shadow-sm p-4"><p class="text-secondary mb-0">Todavía no tienes solicitudes. <a href="#/servicios">Consulta los servicios disponibles</a>.</p></div>';

    container.querySelectorAll('[data-cancel-request]').forEach((button) => {
        button.addEventListener('click', async () => {
            if (!window.confirm('¿Cancelar esta solicitud?')) return;
            button.disabled = true;
            try {
                await API.delete(`/client/mis-registros/${encodeURIComponent(button.dataset.cancelRequest)}`);
                await requestsPage();
            } catch (error) {
                window.alert(apiErrorMessage(error));
                button.disabled = false;
            }
        });
    });
});

// ---------------------------------------------------------------------------
// Área administrativa (Actividad 5.2)
// ---------------------------------------------------------------------------
const adminLoginPage = () => {
    const flash = SessionService.consumeFlash();

    layout(`<div class="container py-5"><div class="auth-card"><div class="card shadow-sm p-4 p-lg-5">
        <div class="text-center mb-4">
            <div class="feature-icon bg-primary-subtle text-primary mx-auto mb-3"><i class="bi bi-shield-lock"></i></div>
            <h1 class="h2 fw-bold">Acceso administrativo</h1>
            <p class="text-secondary">Inicia sesión con tu cuenta de administrador.</p>
        </div>
        <div id="auth-alert" role="status">${flash ? alertBox(flash.message, flash.type) : ''}</div>
        <form id="admin-login-form" novalidate>
            <div class="mb-3"><label for="correo" class="form-label fw-semibold">Correo electrónico</label><input id="correo" name="correo" type="email" class="form-control form-control-lg" maxlength="150" autocomplete="username" required autofocus></div>
            <div class="mb-4"><label for="password" class="form-label fw-semibold">Contraseña</label><input id="password" name="password" type="password" class="form-control form-control-lg" autocomplete="current-password" required></div>
            <button type="submit" class="btn btn-primary btn-lg w-100">Iniciar sesión</button>
        </form>
        <div class="text-center mt-4"><a href="#/inicio"><i class="bi bi-arrow-left me-1"></i>Volver al sitio público</a></div>
    </div></div></div>`);

    const form = app.querySelector('#admin-login-form');
    const alert = app.querySelector('#auth-alert');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        alert.innerHTML = '';

        try {
            const usuario = await AuthService.adminLogin(form.elements.correo.value.trim(), form.elements.password.value);
            SessionService.setFlash(`¡Bienvenido, ${usuario.nombre}! Sesión iniciada correctamente.`, 'success');
            SessionService.redirect('/admin/dashboard');
        } catch (error) {
            alert.innerHTML = alertBox(apiErrorMessage(error));
            form.elements.password.value = '';
            button.disabled = false;
        }
    });
};

const statCard = (icon, label, value, tone = 'primary') => `
    <div class="col-sm-6 col-xl-3"><div class="card shadow-sm h-100 p-4">
        <div class="feature-icon bg-${tone}-subtle text-${tone} mb-3"><i class="bi ${icon}"></i></div>
        <div class="display-6 fw-bold" data-stat="${escapeHtml(label)}">${escapeHtml(value)}</div>
        <div class="text-secondary">${escapeHtml(label)}</div>
    </div></div>`;

const adminDashboardPage = async () => {
    const user = SessionService.getUser();
    const flash = SessionService.consumeFlash();

    layout(`<div class="container py-5">
        ${flash ? alertBox(flash.message, flash.type) : ''}
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <span class="badge text-bg-primary mb-2">Panel administrativo</span>
                <h1 class="fw-bold mb-1" id="admin-welcome">Bienvenido, ${escapeHtml(user?.nombre || 'Administrador')}</h1>
                <p class="text-secondary mb-0"><i class="bi bi-envelope me-1"></i>${escapeHtml(user?.correo || '')}
                    <span class="badge text-bg-warning ms-2">${escapeHtml((user?.roles || []).join(', '))}</span></p>
            </div>
            <div class="d-flex flex-wrap gap-2">
                <a class="btn btn-primary" href="#/admin/reportes"><i class="bi bi-file-earmark-text me-2"></i>Gestionar reportes</a>
                <a class="btn btn-outline-primary" href="#/admin/catalogo"><i class="bi bi-tags me-2"></i>Gestionar catálogo</a>
                <a class="btn btn-outline-success" href="${PUBLIC_APP_URL}" target="_blank" rel="noopener noreferrer"><i class="bi bi-box-arrow-up-right me-2"></i>Ver apartado público</a>
            </div>
        </div>
        <div id="page-content">${loadingIndicator('Cargando indicadores...')}</div>
    </div>`);
    const container = app.querySelector('#page-content');

    try {
        const [reports, categories] = await Promise.all([
            RecursosService.getRecursos('admin'),
            RecursosService.getCategorias('admin'),
        ]);
        const byStatus = reports.reduce((totals, report) => {
            const status = String(report.estado || 'sin estado').toLowerCase();
            totals[status] = (totals[status] || 0) + 1;
            return totals;
        }, {});
        const evidences = reports.reduce((total, report) => total + (report.evidencias?.length || 0), 0);

        container.innerHTML = `
            <div class="row g-4 mb-4">
                ${statCard('bi-file-earmark-text', 'Reportes', reports.length)}
                ${statCard('bi-tags', 'Categorías', categories.length, 'success')}
                ${statCard('bi-images', 'Evidencias', evidences, 'danger')}
                ${statCard('bi-hourglass-split', 'Pendientes', byStatus.pendiente || 0, 'warning')}
            </div>
            <div class="card shadow-sm p-4"><h2 class="h5">Reportes por estado</h2>
                ${Object.keys(byStatus).length
                    ? `<ul class="mb-0">${Object.entries(byStatus).map(([status, total]) => `<li class="text-capitalize">${escapeHtml(status)}: <strong>${total}</strong></li>`).join('')}</ul>`
                    : '<p class="text-secondary mb-0">Aún no hay reportes registrados.</p>'}
            </div>`;
    } catch (error) {
        container.innerHTML = alertBox(apiErrorMessage(error));
    }
};

const adminCatalogPage = async () => {
    layout(`<div class="container py-5">
        ${pageTitle('Panel administrativo', 'Catálogo de servicios públicos', 'Administra servicios, precios, disponibilidad y los apartados que se muestran en el sitio público.')}
        <div id="catalog-content">${loadingIndicator('Cargando catálogo...')}</div>
    </div>`);

    const container = app.querySelector('#catalog-content');
    const load = async (notice = '') => {
        container.innerHTML = loadingIndicator('Cargando catálogo...');
        try {
            const [servicesResponse, sectionsResponse] = await Promise.all([
                API.get('/admin/servicios'),
                API.get('/client/secciones'),
            ]);
            const services = envelopeData(servicesResponse) || [];
            const sections = envelopeData(sectionsResponse)?.categorias_destacadas || [];

            container.innerHTML = `
                ${notice ? alertBox(notice, 'success') : ''}
                <div id="catalog-alert" role="status"></div>
                <div class="d-flex flex-wrap justify-content-end mb-3">
                    <a class="btn btn-outline-success" href="${PUBLIC_APP_URL}" target="_blank" rel="noopener noreferrer">
                        <i class="bi bi-box-arrow-up-right me-1"></i>Abrir sitio público
                    </a>
                </div>
                <section class="card shadow-sm p-4 p-lg-5 mb-4">
                    <h2 class="h4">Agregar al catálogo</h2>
                    <p class="text-secondary">El tipo crea la sección o filtro público donde aparecerá el servicio.</p>
                    <form data-service-create>
                        <div class="row g-3">
                            <div class="col-md-6"><label class="form-label fw-semibold" for="new-service-name">Nombre</label><input id="new-service-name" name="nombre" class="form-control" maxlength="120" required></div>
                            <div class="col-md-6"><label class="form-label fw-semibold" for="new-service-type">Apartado público (tipo)</label><input id="new-service-type" name="tipo" class="form-control" maxlength="80" placeholder="Ej. Parques y jardines" required></div>
                            <div class="col-md-8"><label class="form-label fw-semibold" for="new-service-description">Descripción</label><textarea id="new-service-description" name="descripcion" class="form-control" rows="2" maxlength="5000"></textarea></div>
                            <div class="col-md-2"><label class="form-label fw-semibold" for="new-service-price">Precio (MXN)</label><input id="new-service-price" name="costo" type="number" class="form-control" min="0" max="99999999.99" step="0.01" required></div>
                            <div class="col-md-2 d-flex align-items-end"><div class="form-check mb-2"><input id="new-service-active" name="estado" type="checkbox" class="form-check-input" checked><label class="form-check-label" for="new-service-active">Disponible</label></div></div>
                            <div class="col-12"><button class="btn btn-primary" type="submit"><i class="bi bi-plus-circle me-1"></i>Agregar servicio</button></div>
                        </div>
                    </form>
                </section>
                <section class="card shadow-sm p-4 mb-4">
                    <h2 class="h5">Secciones públicas activas</h2>
                    ${sections.length
                        ? `<div class="d-flex flex-wrap gap-2">${sections.map((section) => `<span class="badge text-bg-light border p-2">${escapeHtml(section.nombre)} · ${escapeHtml(section.cantidad)} servicios</span>`).join('')}</div>`
                        : '<p class="text-secondary mb-0">No hay apartados visibles. Agrega un servicio disponible para crear uno.</p>'}
                </section>
                <section>
                    <h2 class="h4 mb-3">Servicios del catálogo (${services.length})</h2>
                    ${services.length ? services.map((service) => `
                        <article class="card shadow-sm p-4 mb-3">
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                <h3 class="h5 mb-0">Servicio #${escapeHtml(service.id)}</h3>
                                <span class="badge ${service.estado ? 'text-bg-success' : 'text-bg-secondary'}">${service.estado ? 'Disponible públicamente' : 'Desactivado'}</span>
                            </div>
                            <form data-service-edit="${escapeHtml(service.id)}">
                                <div class="row g-3 align-items-end">
                                    <div class="col-md-4"><label class="form-label fw-semibold">Nombre</label><input name="nombre" class="form-control" maxlength="120" value="${escapeHtml(service.nombre)}" required></div>
                                    <div class="col-md-3"><label class="form-label fw-semibold">Apartado público (tipo)</label><input name="tipo" class="form-control" maxlength="80" value="${escapeHtml(service.tipo)}" required></div>
                                    <div class="col-md-2"><label class="form-label fw-semibold">Precio (MXN)</label><input name="costo" type="number" class="form-control" min="0" max="99999999.99" step="0.01" value="${Number(service.costo || 0).toFixed(2)}" required></div>
                                    <div class="col-md-3"><div class="form-check mb-2"><input name="estado" type="checkbox" class="form-check-input" id="service-active-${escapeHtml(service.id)}"${service.estado ? ' checked' : ''}><label class="form-check-label" for="service-active-${escapeHtml(service.id)}">Visible y disponible</label></div></div>
                                    <div class="col-12"><label class="form-label fw-semibold">Descripción</label><textarea name="descripcion" class="form-control" rows="2" maxlength="5000">${escapeHtml(service.descripcion || '')}</textarea></div>
                                    <div class="col-12"><button class="btn btn-outline-primary" type="submit"><i class="bi bi-save me-1"></i>Guardar cambios</button></div>
                                </div>
                            </form>
                        </article>`).join('') : '<div class="empty-state"><i class="bi bi-bag"></i><h3 class="h5">El catálogo aún está vacío</h3><p class="text-secondary mb-0">Agrega el primer servicio usando el formulario.</p></div>'}
                </section>`;
        } catch (error) {
            container.innerHTML = alertBox(apiErrorMessage(error));
        }
    };

    const runAction = async (button, request, successMessage) => {
        button.disabled = true;
        try {
            await request();
            await load(successMessage);
        } catch (error) {
            const alert = container.querySelector('#catalog-alert');
            if (alert) alert.innerHTML = alertBox(apiErrorMessage(error));
            button.disabled = false;
        }
    };

    container.addEventListener('submit', async (event) => {
        const form = event.target;
        if (!(form instanceof HTMLFormElement)) return;
        event.preventDefault();

        const payload = {
            nombre: form.elements.nombre.value.trim(),
            tipo: form.elements.tipo.value.trim(),
            descripcion: form.elements.descripcion.value.trim() || null,
            costo: Number(form.elements.costo.value),
            estado: form.elements.estado.checked,
        };
        const button = form.querySelector('button[type="submit"]');
        const serviceId = form.dataset.serviceEdit;
        await runAction(
            button,
            () => serviceId
                ? API.patch(`/admin/servicios/${encodeURIComponent(serviceId)}`, payload)
                : API.post('/admin/servicios', payload),
            serviceId ? 'Servicio actualizado correctamente.' : 'Servicio agregado al catálogo.'
        );
    });

    await load();
};

const rolesManagementPage = async () => {
    layout(`<div class="container py-5">
        ${pageTitle('Panel administrativo', 'Roles y personal', 'Crea equipos, limita sus reportes por categoría y asigna usuarios existentes.')}
        <div id="roles-content">${loadingIndicator('Cargando roles y usuarios...')}</div>
    </div>`);

    const container = app.querySelector('#roles-content');

    const load = async (notice = '') => {
        container.innerHTML = loadingIndicator('Cargando roles y usuarios...');
        try {
            const [rolesResponse, usersResponse, categories] = await Promise.all([
                API.get('/admin/roles'),
                API.get('/admin/usuarios'),
                RecursosService.getCategorias('admin'),
            ]);
            const roles = envelopeData(rolesResponse) || [];
            const users = envelopeData(usersResponse) || [];
            const categoryChoices = categories.map((category) => `
                <label class="form-check">
                    <input class="form-check-input" type="checkbox" name="categorias" value="${escapeHtml(category.id_categoria)}">
                    <span class="form-check-label">${escapeHtml(category.nombre)}</span>
                </label>`).join('');

            container.innerHTML = `
                ${notice ? alertBox(notice, 'success') : ''}
                <div id="roles-alert" role="status"></div>
                <section class="card shadow-sm p-4 p-lg-5 mb-4">
                    <h2 class="h4">Crear un rol</h2>
                    <p class="text-secondary">Cada rol debe tener al menos una categoría. Sus integrantes solo verán reportes de esas categorías.</p>
                    <form data-role-create>
                        <div class="row g-3">
                            <div class="col-md-6"><label class="form-label fw-semibold" for="new-role-name">Nombre</label><input id="new-role-name" name="nombre" class="form-control" maxlength="50" required></div>
                            <div class="col-md-6"><label class="form-label fw-semibold" for="new-role-description">Descripción</label><input id="new-role-description" name="descripcion" class="form-control" maxlength="255"></div>
                            <fieldset class="col-12"><legend class="form-label fw-semibold">Categorías visibles</legend>
                                <div class="d-flex flex-wrap gap-3">${categoryChoices || '<span class="text-secondary">No hay categorías disponibles.</span>'}</div>
                            </fieldset>
                            <div class="col-12"><button class="btn btn-primary" type="submit"${categories.length ? '' : ' disabled'}><i class="bi bi-plus-circle me-1"></i>Crear rol</button></div>
                        </div>
                    </form>
                </section>
                <section>
                    <h2 class="h4 mb-3">Roles creados</h2>
                    ${roles.length ? roles.map((role) => {
                        const selectedCategories = new Set((role.categorias || []).map((category) => String(category.id_categoria)));
                        const members = role.usuarios || [];
                        const availableUsers = users.filter((user) => !members.some((member) => Number(member.id_usuario) === Number(user.id_usuario)));
                        return `
                            <article class="card shadow-sm p-4 mb-3">
                                <form data-role-edit="${escapeHtml(role.id_rol)}">
                                    <div class="row g-3 align-items-start">
                                        <div class="col-md-5"><label class="form-label fw-semibold">Nombre</label><input name="nombre" class="form-control" maxlength="50" value="${escapeHtml(role.nombre)}" required></div>
                                        <div class="col-md-7"><label class="form-label fw-semibold">Descripción</label><input name="descripcion" class="form-control" maxlength="255" value="${escapeHtml(role.descripcion || '')}"></div>
                                        <fieldset class="col-12"><legend class="form-label fw-semibold">Categorías visibles</legend>
                                            <div class="d-flex flex-wrap gap-3">${categories.map((category) => `
                                                <label class="form-check">
                                                    <input class="form-check-input" type="checkbox" name="categorias" value="${escapeHtml(category.id_categoria)}"${selectedCategories.has(String(category.id_categoria)) ? ' checked' : ''}>
                                                    <span class="form-check-label">${escapeHtml(category.nombre)}</span>
                                                </label>`).join('')}
                                            </div>
                                        </fieldset>
                                        <div class="col-12 d-flex flex-wrap gap-2">
                                            <button class="btn btn-outline-primary" type="submit"><i class="bi bi-save me-1"></i>Guardar cambios</button>
                                            <button class="btn btn-outline-danger" type="button" data-delete-role="${escapeHtml(role.id_rol)}"><i class="bi bi-trash me-1"></i>Eliminar rol</button>
                                        </div>
                                    </div>
                                </form>
                                <hr>
                                <h3 class="h6">Integrantes (${members.length})</h3>
                                ${members.length ? `<ul class="list-group mb-3">${members.map((member) => `
                                    <li class="list-group-item d-flex flex-wrap align-items-center justify-content-between gap-2">
                                        <span>${escapeHtml(member.nombre)} <small class="text-secondary">${escapeHtml(member.correo)}</small></span>
                                        <button class="btn btn-sm btn-outline-danger" type="button" data-remove-member="${escapeHtml(role.id_rol)}" data-user-id="${escapeHtml(member.id_usuario)}">Quitar</button>
                                    </li>`).join('')}</ul>` : '<p class="text-secondary">Este rol todavía no tiene integrantes.</p>'}
                                <form class="row g-2 align-items-end" data-add-member="${escapeHtml(role.id_rol)}">
                                    <div class="col-md-8"><label class="form-label" for="member-${escapeHtml(role.id_rol)}">Agregar usuario existente</label>
                                        <select id="member-${escapeHtml(role.id_rol)}" name="id_usuario" class="form-select"${availableUsers.length ? '' : ' disabled'} required>
                                            ${availableUsers.length
                                                ? availableUsers.map((user) => `<option value="${escapeHtml(user.id_usuario)}">${escapeHtml(user.nombre)} — ${escapeHtml(user.correo)}</option>`).join('')
                                                : '<option value="">No hay usuarios disponibles</option>'}
                                        </select>
                                    </div>
                                    <div class="col-md-4"><button class="btn btn-outline-primary w-100" type="submit"${availableUsers.length ? '' : ' disabled'}><i class="bi bi-person-plus me-1"></i>Agregar integrante</button></div>
                                </form>
                            </article>`;
                    }).join('') : '<div class="empty-state"><i class="bi bi-people"></i><h3 class="h5">Todavía no hay roles de personal</h3><p class="text-secondary mb-0">Crea un rol para comenzar a asignar categorías y usuarios.</p></div>'}
                </section>`;
        } catch (error) {
            container.innerHTML = alertBox(apiErrorMessage(error));
        }
    };

    const runAction = async (button, request, successMessage) => {
        button.disabled = true;
        try {
            await request();
            await load(successMessage);
        } catch (error) {
            const alert = container.querySelector('#roles-alert');
            if (alert) alert.innerHTML = alertBox(apiErrorMessage(error));
            button.disabled = false;
        }
    };

    container.addEventListener('submit', async (event) => {
        const form = event.target;
        if (!(form instanceof HTMLFormElement)) return;
        event.preventDefault();

        const button = form.querySelector('button[type="submit"]');
        const categories = [...form.querySelectorAll('input[name="categorias"]:checked')].map((input) => Number(input.value));
        if (form.matches('[data-role-create]') || form.matches('[data-role-edit]')) {
            if (!categories.length) {
                container.querySelector('#roles-alert').innerHTML = alertBox('Selecciona al menos una categoría para el rol.');
                return;
            }
            const payload = {
                nombre: form.elements.nombre.value.trim(),
                descripcion: form.elements.descripcion.value.trim() || null,
                categorias: categories,
            };
            const roleId = form.dataset.roleEdit;
            await runAction(
                button,
                () => roleId ? API.patch(`/admin/roles/${encodeURIComponent(roleId)}`, payload) : API.post('/admin/roles', payload),
                roleId ? 'Rol actualizado correctamente.' : 'Rol creado correctamente.'
            );
            return;
        }

        const roleId = form.dataset.addMember;
        if (roleId) {
            await runAction(
                button,
                () => API.post(`/admin/roles/${encodeURIComponent(roleId)}/usuarios`, { id_usuario: Number(form.elements.id_usuario.value) }),
                'Integrante agregado correctamente.'
            );
        }
    });

    container.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-delete-role], [data-remove-member]');
        if (!button) return;

        if (button.hasAttribute('data-delete-role')) {
            if (!window.confirm('¿Eliminar este rol? Sus integrantes conservarán sus cuentas, pero perderán este acceso.')) return;
            const roleId = button.dataset.deleteRole;
            await runAction(button, () => API.delete(`/admin/roles/${encodeURIComponent(roleId)}`), 'Rol eliminado correctamente.');
            return;
        }

        const roleId = button.dataset.removeMember;
        const userId = button.dataset.userId;
        await runAction(
            button,
            () => API.delete(`/admin/roles/${encodeURIComponent(roleId)}/usuarios/${encodeURIComponent(userId)}`),
            'Integrante retirado del rol correctamente.'
        );
    });

    await load();
};

const staffLoginPage = () => {
    const flash = SessionService.consumeFlash();

    layout(`<div class="container py-5"><div class="auth-card"><div class="card shadow-sm p-4 p-lg-5">
        <div class="text-center mb-4">
            <div class="feature-icon bg-info-subtle text-info mx-auto mb-3"><i class="bi bi-people"></i></div>
            <h1 class="h2 fw-bold">Acceso de personal</h1>
            <p class="text-secondary">Inicia sesión con una cuenta agregada a un rol de personal.</p>
        </div>
        <div id="auth-alert" role="status">${flash ? alertBox(flash.message, flash.type) : ''}</div>
        <form id="staff-login-form" novalidate>
            <div class="mb-3"><label for="correo" class="form-label fw-semibold">Correo electrónico</label><input id="correo" name="correo" type="email" class="form-control form-control-lg" maxlength="150" autocomplete="username" required autofocus></div>
            <div class="mb-4"><label for="password" class="form-label fw-semibold">Contraseña</label><input id="password" name="password" type="password" class="form-control form-control-lg" autocomplete="current-password" required></div>
            <button type="submit" class="btn btn-info btn-lg w-100">Iniciar sesión</button>
        </form>
        <div class="text-center mt-4"><a href="#/inicio"><i class="bi bi-arrow-left me-1"></i>Volver al sitio público</a></div>
    </div></div></div>`);

    const form = app.querySelector('#staff-login-form');
    const alert = app.querySelector('#auth-alert');
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        alert.innerHTML = '';
        try {
            const usuario = await StaffAuthService.login(form.elements.correo.value.trim(), form.elements.password.value);
            SessionService.setFlash(`¡Bienvenido, ${usuario.nombre}!`, 'success');
            SessionService.redirect('/personal/reportes');
        } catch (error) {
            alert.innerHTML = alertBox(apiErrorMessage(error));
            form.elements.password.value = '';
            button.disabled = false;
        }
    });
};

const staffReportsPage = async () => {
    const user = SessionService.getUser();
    layout(`<div class="container py-5">
        ${pageTitle('Área de personal', 'Reportes asignados', `Solo lectura · Categorías: ${(user?.categorias || []).map((category) => category.nombre).join(', ') || 'sin categorías'}`)}
        <div id="staff-reports-content">${loadingIndicator('Cargando reportes asignados...')}</div>
    </div>`);
    const container = app.querySelector('#staff-reports-content');

    try {
        const reports = await RecursosService.getRecursos('staff');
        container.innerHTML = reports.length
            ? `<div class="row g-4">${reports.map((report) => `<div class="col-sm-6 col-xl-4">${reportCard(report, false, true)}</div>`).join('')}</div>`
            : '<div class="empty-state"><i class="bi bi-inbox"></i><h2 class="h4">No hay reportes en tus categorías</h2><p class="text-secondary mb-0">Cuando se registre un reporte asignado a tu equipo, aparecerá aquí.</p></div>';
        bindImageFallbacks(container);
    } catch (error) {
        container.innerHTML = alertBox(apiErrorMessage(error));
    }
};

const logout = async () => {
    if (SessionService.isStaff()) {
        await StaffAuthService.logout();
        return;
    }

    // Sesión administrativa: POST /admin/logout (revoca el token), limpia sessionStorage y redirige al Login
    if (SessionService.isAdmin()) {
        await AuthService.adminLogout();
        return;
    }

    try {
        await API.post('/client/logout', null, { skipAuthHandler: true });
    } catch (error) {
        if (error.response?.status !== 401) {
            window.alert(apiErrorMessage(error));
            return;
        }
    }

    SessionService.clear();
    currentUser = null;
    navigate('inicio');
};

/**
 * GUARDIA DE RUTAS (equivalente a CanActivate): se evalúa antes de pintar cualquier vista.
 * Devuelve true si la navegación puede continuar; si no, redirige y devuelve false.
 *  - Todo lo que cuelga de #/admin/... (excepto el login) exige sesión de administrador.
 *  - El login administrativo no se muestra a quien ya tiene sesión (va al dashboard).
 * El login no está protegido, por lo que nunca se generan bucles de redirección.
 */
const canActivate = (name) => {
    if (name === 'admin/login') {
        if (SessionService.isAdmin()) {
            SessionService.redirect('/admin/dashboard');
            return false;
        }
        return true;
    }

    if (name === 'personal/login') {
        if (SessionService.isStaff()) {
            SessionService.redirect('/personal/reportes');
            return false;
        }
        if (SessionService.isAdmin()) {
            SessionService.redirect('/admin/dashboard');
            return false;
        }
        return true;
    }

    if (isStaffArea(name) && !SessionService.isStaff()) {
        if (!SessionService.isAuthenticated()) SessionService.clear();
        if (!SessionService.hasFlash()) {
            SessionService.setFlash('Debes iniciar sesión con una cuenta de personal autorizada.', 'warning');
        }
        SessionService.redirect(STAFF_LOGIN_ROUTE);
        return false;
    }

    if (isAdminArea(name) && !SessionService.isAdmin()) {
        // Resto de sesión incompleta (p. ej. token borrado a mano): se elimina por completo
        if (!SessionService.isAuthenticated()) SessionService.clear();
        if (!SessionService.hasFlash()) {
            SessionService.setFlash('Debes iniciar sesión como administrador para acceder a esa sección.', 'warning');
        }
        SessionService.redirect(ADMIN_LOGIN_ROUTE);
        return false;
    }

    return true;
};

const render = async () => {
    const currentRoute = route();
    syncCurrentUser();

    if (!canActivate(currentRoute)) return;

    try {
        const adminDetailMatch = currentRoute.match(/^admin\/reportes\/([^/]+)$/);
        if (adminDetailMatch) {
            await resourceDetailPage(decodeURIComponent(adminDetailMatch[1]), 'admin');
            return;
        }

        const staffDetailMatch = currentRoute.match(/^personal\/reportes\/([^/]+)$/);
        if (staffDetailMatch) {
            await resourceDetailPage(decodeURIComponent(staffDetailMatch[1]), 'staff');
            return;
        }

        const detailMatch = currentRoute.match(/^reportes\/([^/]+)$/);
        if (detailMatch) {
            await resourceDetailPage(decodeURIComponent(detailMatch[1]));
            return;
        }

        const pages = {
            inicio: homePage,
            mapa: cotoMapView,
            reportes: cotoMapView,
            'admin/login': adminLoginPage,
            'admin/dashboard': adminDashboardPage,
            'admin/catalogo': adminCatalogPage,
            'admin/reportes': () => reportsView(true),
            'admin/roles': rolesManagementPage,
            'personal/login': staffLoginPage,
            'personal/reportes': staffReportsPage,
            denuncias: reportFormPage,
            servicios: servicesPage,
            login: () => authPage(false),
            registro: () => authPage(true),
            perfil: profilePage,
            solicitudes: requestsPage,
        };
        // Cualquier otra URL administrativa desconocida cae en el dashboard (ya validado por el guard)
        await (pages[currentRoute] || (
            isAdminArea(currentRoute) ? adminDashboardPage : isStaffArea(currentRoute) ? staffReportsPage : homePage
        ))();
    } catch (error) {
        layout(`<div class="container py-5">${alertBox(apiErrorMessage(error))}<a href="#/inicio" class="btn btn-primary">Volver al inicio</a></div>`);
    }
};

/**
 * Al cargar/recargar la página valida contra la API que el token guardado siga vigente.
 * Si el token falta, está vencido, fue revocado o alterado, la sesión se destruye y el
 * guard envía al Login cuando se intenta entrar al área administrativa.
 */
const restoreSession = async () => {
    if (!SessionService.getToken() || !SessionService.getUser()) {
        SessionService.clear();
        return;
    }

    try {
        if (SessionService.isStaff()) {
            await StaffAuthService.profile();
        } else if (SessionService.isAdmin()) {
            await AuthService.adminProfile();
        } else {
            const response = await API.get('/client/perfil', { skipAuthHandler: true });
            SessionService.updateUser(envelopeData(response));
        }
    } catch (error) {
        const status = error.response?.status;
        if (status === 401 || status === 403) {
            SessionService.clear();
            SessionService.setFlash('Tu sesión expiró o ya no es válida. Inicia sesión nuevamente.', 'warning');
            return;
        }
        console.error('No se pudo verificar la sesión con la API.', error);
    }
};

window.addEventListener('hashchange', render);

restoreSession().finally(render);
