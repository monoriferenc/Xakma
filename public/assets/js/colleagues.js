
/* ==========================================
   XAKMAINTRA – MUNKATÁRSAK FRONTEND
   public/assets/js/colleagues.js
========================================== */

const Colleagues = (() => {

    const API = `${API_BASE_URL}/employees`;

    let users = [];
    let filteredUsers = [];
    let currentView = 'grid';

    const container = () =>
        document.getElementById('viewContainer');

    // --------------------------------------
    // HTML BIZTONSÁG
    // --------------------------------------

    function esc(value) {
        return escapeHTML(value);
    }

    function name(user) {
        return `${user.last_name} ${user.first_name}`;
    }

    function initials(user) {
        return `${user.last_name?.[0] || ''}${user.first_name?.[0] || ''}`;
    }

    function active(user) {
        return user.status === 'active';
    }

    // --------------------------------------
    // API KÉRÉS
    // --------------------------------------

    async function request(url, options = {}) {

        // --------------------------------------
        // KÖZPONTI API KÉRÉS
        // --------------------------------------

        async function request(url, options = {}) {

            // A teljes API URL-ből relatív végpontot készítünk.
            const endpoint = url.startsWith(API_BASE_URL)
                ? url.substring(API_BASE_URL.length)
                : url;

            const response = await authFetch(endpoint, options);

            let result;

            try {
                result = await response.json();
            } catch {
                throw new Error(
                    'A szerver nem érvényes JSON választ küldött.'
                );
            }

            if (!response.ok) {
                throw new Error(
                    result.message || 'Sikertelen szerverkérés.'
                );
            }

            return result;
        }
    }

    // --------------------------------------
    // OLDAL BETÖLTÉSE
    // --------------------------------------

    function init() {

        container().innerHTML = `

            <section class="colleagues-page">

                <div class="d-flex flex-wrap justify-content-between
                    align-items-center gap-3 mb-4">

                    <div>
                        <h4 class="fw-bold mb-1">Munkatársak</h4>
                        <p class="text-muted small mb-0">
                            A XakmaIntra munkatársi címtára.
                        </p>
                    </div>

                    <button class="btn btn-accent rounded-3"
                        id="addColleagueBtn">
                        <i class="bi bi-person-plus me-1"></i>
                        Új munkatárs
                    </button>

                </div>

                <!-- STATISZTIKÁK -->

                <div class="row g-3 mb-4">

                    <div class="col-6 col-xl-3">
                        <div class="colleague-stat-card">
                            <div class="colleague-stat-icon bg-primary-subtle text-primary">
                                <i class="bi bi-people"></i>
                            </div>
                            <p class="colleague-stat-number" id="totalUsers">0</p>
                            <span class="colleague-stat-label">Összes munkatárs</span>
                        </div>
                    </div>

                    <div class="col-6 col-xl-3">
                        <div class="colleague-stat-card">
                            <div class="colleague-stat-icon bg-success-subtle text-success">
                                <i class="bi bi-person-check"></i>
                            </div>
                            <p class="colleague-stat-number" id="activeUsers">0</p>
                            <span class="colleague-stat-label">Aktív munkatárs</span>
                        </div>
                    </div>

                    <div class="col-6 col-xl-3">
                        <div class="colleague-stat-card">
                            <div class="colleague-stat-icon bg-warning-subtle text-warning">
                                <i class="bi bi-building"></i>
                            </div>
                            <p class="colleague-stat-number" id="departmentCount">0</p>
                            <span class="colleague-stat-label">Részlegek</span>
                        </div>
                    </div>

                    <div class="col-6 col-xl-3">
                        <div class="colleague-stat-card">
                            <div class="colleague-stat-icon bg-danger-subtle text-danger">
                                <i class="bi bi-person-x"></i>
                            </div>
                            <p class="colleague-stat-number" id="inactiveUsers">0</p>
                            <span class="colleague-stat-label">Inaktív munkatárs</span>
                        </div>
                    </div>

                </div>

                <!-- KERESÉS -->

                <div class="colleague-toolbar mb-4">

                    <div class="row g-2">

                        <div class="col-lg-5">
                            <input type="search"
                                id="colleagueSearch"
                                class="form-control bg-light"
                                placeholder="Keresés név vagy e-mail alapján...">
                        </div>

                        <div class="col-lg-3">
                            <select id="departmentFilter"
                                class="form-select bg-light">
                                <option value="">Minden részleg</option>
                            </select>
                        </div>

                        <div class="col-lg-2">
                            <select id="statusFilter"
                                class="form-select bg-light">
                                <option value="">Minden státusz</option>
                                <option value="active">Aktív</option>
                                <option value="inactive">Inaktív</option>
                            </select>
                        </div>

                        <div class="col-lg-2">
                            <div class="btn-group w-100">
                                <button class="btn btn-outline-secondary active"
                                    id="gridBtn">
                                    <i class="bi bi-grid"></i>
                                </button>
                                <button class="btn btn-outline-secondary"
                                    id="tableBtn">
                                    <i class="bi bi-list-ul"></i>
                                </button>
                            </div>
                        </div>

                    </div>

                </div>

                <!-- LISTA -->

                <div id="colleagueContent">

                    <div class="text-center py-5">
                        <div class="spinner-border text-primary"></div>
                        <p class="text-muted mt-2">Betöltés...</p>
                    </div>

                </div>

            </section>

            <!-- ADATLAP MODAL -->

            <div class="modal fade" id="employeeDetailsModal" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content border-0 shadow">
                        <div class="modal-header">
                            <h5 class="modal-title fw-bold">Munkatársi adatlap</h5>
                            <button class="btn-close"
                                data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body" id="employeeDetailsBody"></div>
                    </div>
                </div>
            </div>

            <!-- ÚJ MUNKATÁRS MODAL -->

            <div class="modal fade" id="employeeCreateModal" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content border-0 shadow">

                        <form id="employeeCreateForm">

                            <div class="modal-header">
                                <h5 class="modal-title fw-bold">
                                    Új munkatárs hozzáadása
                                </h5>
                                <button class="btn-close"
                                    type="button"
                                    data-bs-dismiss="modal"></button>
                            </div>

                            <div class="modal-body">

                                <div class="row g-3">

                                    <div class="col-md-6">
                                        <label class="form-label small fw-semibold">
                                            Vezetéknév *
                                        </label>
                                        <input name="last_name"
                                            class="form-control" required>
                                    </div>

                                    <div class="col-md-6">
                                        <label class="form-label small fw-semibold">
                                            Keresztnév *
                                        </label>
                                        <input name="first_name"
                                            class="form-control" required>
                                    </div>

                                    <div class="col-12">
                                        <label class="form-label small fw-semibold">
                                            Munkahelyi e-mail *
                                        </label>
                                        <input name="email" type="email"
                                            class="form-control" required>
                                    </div>

                                    <div class="col-md-6">
                                        <label class="form-label small fw-semibold">
                                            Részleg *
                                        </label>
                                        <select name="department"
                                            class="form-select" required>
                                            <option value="">Válassz...</option>
                                            <option>Fejlesztés</option>
                                            <option>HR</option>
                                            <option>Marketing</option>
                                            <option>IT</option>
                                        </select>
                                    </div>

                                    <div class="col-md-6">
                                        <label class="form-label small fw-semibold">
                                            Munkakör *
                                        </label>
                                        <input name="role"
                                            class="form-control" required>
                                    </div>

                                    <div class="col-12">
                                        <label class="form-label small fw-semibold">
                                            Telefonszám
                                        </label>
                                        <input name="phone"
                                            class="form-control">
                                    </div>

                                    <div class="col-12">
                                        <label class="form-label small fw-semibold">
                                            Kezdeti jelszó *
                                        </label>
                                        <input name="password"
                                            type="password"
                                            minlength="8"
                                            class="form-control"
                                            autocomplete="new-password"
                                            required>
                                    </div>

                                </div>

                                <div id="employeeError"
                                    class="alert alert-danger small mt-3 d-none">
                                </div>

                            </div>

                            <div class="modal-footer">
                                <button type="button"
                                    class="btn btn-light"
                                    data-bs-dismiss="modal">
                                    Mégse
                                </button>

                                <button type="submit"
                                    class="btn btn-accent">
                                    <i class="bi bi-check-lg me-1"></i>
                                    Munkatárs mentése
                                </button>
                            </div>

                        </form>

                    </div>
                </div>
            </div>
        `;

        bindEvents();
        loadUsers();
    }

    // --------------------------------------
    // ESEMÉNYEK
    // --------------------------------------

    function bindEvents() {

        document.getElementById('addColleagueBtn')
            .addEventListener('click', openCreateModal);

        document.getElementById('colleagueSearch')
            .addEventListener('input', filterUsers);

        document.getElementById('departmentFilter')
            .addEventListener('change', filterUsers);

        document.getElementById('statusFilter')
            .addEventListener('change', filterUsers);

        document.getElementById('gridBtn')
            .addEventListener('click', () => setView('grid'));

        document.getElementById('tableBtn')
            .addEventListener('click', () => setView('table'));

        document.getElementById('employeeCreateForm')
            .addEventListener('submit', createUser);

    }

    // --------------------------------------
    // MUNKATÁRSAK LEKÉRÉSE
    // --------------------------------------

    // --------------------------------------
    // MUNKATÁRSAK LEKÉRÉSE – JAVÍTOTT
    // --------------------------------------

    async function loadUsers() {

        const content = document.getElementById('colleagueContent');

        try {

            content.innerHTML = `
            <div class="text-center py-5">
                <div class="spinner-border text-primary"></div>
                <p class="text-muted mt-2">Munkatársak betöltése...</p>
            </div>
        `;

            const result = await request(API);

            /*
             * Többféle API válasz támogatása:
             *
             * 1. [ {...}, {...} ]
             * 2. { users: [...] }
             * 3. { data: [...] }
             * 4. { data: { users: [...] } }
             */

            let employeeData = [];

            if (Array.isArray(result)) {

                employeeData = result;

            } else if (Array.isArray(result.users)) {

                employeeData = result.users;

            } else if (Array.isArray(result.data)) {

                employeeData = result.data;

            } else if (Array.isArray(result.data?.users)) {

                employeeData = result.data.users;

            } else if (Array.isArray(result.employees)) {

                employeeData = result.employees;

            } else {

                console.error('Hibás API válasz:', result);

                throw new Error(
                    'A szerver nem megfelelő formátumban küldte a munkatársakat.'
                );

            }

            // Adatok ellenőrzése és normalizálása

            users = employeeData.map(user => ({

                ...user,

                id: Number(user.id),

                last_name: user.last_name || '',

                first_name: user.first_name || '',

                email: user.email || '',

                department: user.department || '',

                role: user.role || '',

                phone: user.phone || '',

                status: user.status || 'active'

            }));

            populateDepartments();

            renderStats();

            filterUsers();

        } catch (error) {

            console.error('Munkatársak betöltési hiba:', error);

            content.innerHTML = `
            <div class="alert alert-danger">
                <i class="bi bi-exclamation-triangle me-2"></i>

                ${esc(error.message)}

                <button class="btn btn-sm btn-outline-danger ms-2"
                    id="retryColleagues">
                    <i class="bi bi-arrow-clockwise"></i>
                    Újrapróbálás
                </button>
            </div>
        `;

            document.getElementById('retryColleagues')
                .addEventListener('click', loadUsers);

        }

    }
    // --------------------------------------
    // RÉSZLEGEK
    // --------------------------------------

    function populateDepartments() {

        const select = document.getElementById('departmentFilter');

        const selected = select.value;

        const departments = [
            ...new Set(users.map(user => user.department).filter(Boolean))
        ].sort();

        select.innerHTML = `
            <option value="">Minden részleg</option>
            ${departments.map(item => `
                <option value="${esc(item)}">${esc(item)}</option>
            `).join('')}
        `;

        select.value = selected;
    }

    // --------------------------------------
    // STATISZTIKA
    // --------------------------------------

    function renderStats() {

        const activeCount = users.filter(active).length;

        const departments = new Set(
            users.map(user => user.department).filter(Boolean)
        );

        document.getElementById('totalUsers').textContent = users.length;
        document.getElementById('activeUsers').textContent = activeCount;
        document.getElementById('inactiveUsers').textContent =
            users.length - activeCount;

        document.getElementById('departmentCount').textContent =
            departments.size;
    }

    // --------------------------------------
    // KERESÉS ÉS SZŰRÉS
    // --------------------------------------

    function filterUsers() {

        const search = document.getElementById('colleagueSearch')
            .value.toLowerCase().trim();

        const department = document.getElementById('departmentFilter').value;

        const status = document.getElementById('statusFilter').value;

        filteredUsers = users.filter(user => {

            const text = [
                name(user),
                user.email,
                user.role,
                user.department
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return (
                text.includes(search) &&
                (!department || user.department === department) &&
                (!status || user.status === status)
            );

        });

        renderUsers();

    }

    // --------------------------------------
    // NÉZETVÁLTÁS
    // --------------------------------------

    function setView(view) {

        currentView = view;

        document.getElementById('gridBtn')
            .classList.toggle('active', view === 'grid');

        document.getElementById('tableBtn')
            .classList.toggle('active', view === 'table');

        renderUsers();
    }

    // --------------------------------------
    // KÁRTYÁS / TÁBLÁZATOS MEGJELENÍTÉS
    // --------------------------------------

    function renderUsers() {

        const content = document.getElementById('colleagueContent');

        if (!filteredUsers.length) {

            content.innerHTML = `
                <div class="colleague-empty">
                    <i class="bi bi-people"></i>
                    <h6>Nincs találat</h6>
                    <p class="small">Próbálj más keresési feltételt.</p>
                </div>
            `;

            return;
        }

        content.innerHTML = currentView === 'grid'
            ? renderGrid()
            : renderTable();

    }

    function renderGrid() {

        return `
            <div class="row g-3">

                ${filteredUsers.map(user => `

                    <div class="col-md-6 col-xl-4">

                        <div class="colleague-card">

                            <div class="d-flex gap-3 align-items-center mb-3">

                                <div class="colleague-avatar">
                                    ${esc(initials(user))}
                                </div>

                                <div class="flex-grow-1 overflow-hidden">

                                    <div class="colleague-name text-truncate">
                                        ${esc(name(user))}
                                    </div>

                                    <div class="colleague-role text-truncate">
                                        ${esc(user.role)}
                                    </div>

                                </div>

                                <span class="colleague-status
                                    ${active(user) ? 'active' : 'inactive'}">
                                    ${active(user) ? 'Aktív' : 'Inaktív'}
                                </span>

                            </div>

                            <div class="mb-3">
                                <span class="colleague-department">
                                    <i class="bi bi-building me-1"></i>
                                    ${esc(user.department)}
                                </span>
                            </div>

                            <div class="colleague-info mb-2">
                                <i class="bi bi-envelope"></i>
                                ${esc(user.email)}
                            </div>

                            <div class="colleague-info">
                                <i class="bi bi-telephone"></i>
                                ${esc(user.phone || 'Nincs megadva')}
                            </div>

                            <div class="colleague-card-footer
                                d-flex justify-content-between align-items-center">

                                <small class="text-muted">Munkatársi adatlap</small>

                                <button class="colleague-view-btn"
                                    data-details="${Number(user.id)}">
                                    Részletek
                                    <i class="bi bi-arrow-right"></i>
                                </button>

                            </div>

                        </div>

                    </div>

                `).join('')}

            </div>
        `;
    }

    function renderTable() {

        return `
            <div class="card border-0 shadow-sm rounded-3">
                <div class="table-responsive">

                    <table class="table colleague-table mb-0">

                        <thead>
                            <tr>
                                <th>Munkatárs</th>
                                <th>Részleg</th>
                                <th>Munkakör</th>
                                <th>E-mail</th>
                                <th>Státusz</th>
                                <th>Művelet</th>
                            </tr>
                        </thead>

                        <tbody>

                            ${filteredUsers.map(user => `

                                <tr>
                                    <td>
                                        <div class="d-flex align-items-center gap-2">
                                            <div class="colleague-avatar"
                                                style="width:38px;height:38px">
                                                ${esc(initials(user))}
                                            </div>
                                            <span class="fw-semibold">
                                                ${esc(name(user))}
                                            </span>
                                        </div>
                                    </td>

                                    <td>${esc(user.department)}</td>
                                    <td>${esc(user.role)}</td>
                                    <td>${esc(user.email)}</td>

                                    <td>
                                        <span class="colleague-status
                                            ${active(user) ? 'active' : 'inactive'}">
                                            ${active(user) ? 'Aktív' : 'Inaktív'}
                                        </span>
                                    </td>

                                    <td>
                                        <button class="btn btn-sm btn-light"
                                            data-details="${Number(user.id)}">
                                            <i class="bi bi-eye"></i>
                                        </button>
                                    </td>
                                </tr>

                            `).join('')}

                        </tbody>
                    </table>

                </div>
            </div>
        `;
    }

    // Dinamikus lista eseménydelegálása

    document.addEventListener('click', event => {

        const button = event.target.closest('[data-details]');

        if (button && document.getElementById('colleagueContent')?.contains(button)) {
            showDetails(button.dataset.details);
        }

    });

    // --------------------------------------
    // RÉSZLETES ADATLAP
    // --------------------------------------

    async function showDetails(id) {

        try {

            const result = await request(`${API}/${id}`);

            const user = result.user;

            document.getElementById('employeeDetailsBody').innerHTML = `

                <div class="text-center mb-4">

                    <div class="colleague-avatar mx-auto mb-3"
                        style="width:75px;height:75px;font-size:1.4rem">
                        ${esc(initials(user))}
                    </div>

                    <h5 class="fw-bold">${esc(name(user))}</h5>
                    <p class="text-muted small">${esc(user.role)}</p>

                    <span class="colleague-status
                        ${active(user) ? 'active' : 'inactive'}">
                        ${active(user) ? 'Aktív munkatárs' : 'Inaktív munkatárs'}
                    </span>

                </div>

                <hr>

                <div class="colleague-info mb-3">
                    <i class="bi bi-building"></i>
                    <strong>Részleg:</strong> ${esc(user.department)}
                </div>

                <div class="colleague-info mb-3">
                    <i class="bi bi-envelope"></i>
                    <strong>E-mail:</strong> ${esc(user.email)}
                </div>

                <div class="colleague-info mb-3">
                    <i class="bi bi-telephone"></i>
                    <strong>Telefon:</strong> ${esc(user.phone || 'Nincs megadva')}
                </div>

                <div class="colleague-info mb-3">
                    <i class="bi bi-calendar"></i>
                    <strong>Születésnap:</strong> ${esc(user.birthday || 'Nincs megadva')}
                </div>

                <hr>

                <button class="btn btn-outline-secondary btn-sm w-100"
                    id="toggleEmployeeStatus">
                    ${active(user) ? 'Munkatárs inaktiválása' : 'Munkatárs aktiválása'}
                </button>

            `;

            document.getElementById('toggleEmployeeStatus')
                .addEventListener('click', () => {
                    updateStatus(
                        id,
                        active(user) ? 'inactive' : 'active'
                    );
                });

            bootstrap.Modal.getOrCreateInstance(
                document.getElementById('employeeDetailsModal')
            ).show();

        } catch (error) {

            alert(error.message);

        }
    }

    // --------------------------------------
    // STÁTUSZ MÓDOSÍTÁSA
    // --------------------------------------

    async function updateStatus(id, status) {

        if (!confirm('Biztosan módosítod a munkatárs státuszát?')) {
            return;
        }

        try {

            await request(`${API}/${id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status })
            });

            bootstrap.Modal.getInstance(
                document.getElementById('employeeDetailsModal')
            )?.hide();

            await loadUsers();

        } catch (error) {

            alert(error.message);

        }
    }

    // --------------------------------------
    // ÚJ MUNKATÁRS MODAL
    // --------------------------------------

    function openCreateModal() {

        document.getElementById('employeeCreateForm').reset();

        document.getElementById('employeeError')
            .classList.add('d-none');

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById('employeeCreateModal')
        ).show();

    }

    // --------------------------------------
    // ÚJ MUNKATÁRS MENTÉSE
    // --------------------------------------

    // --------------------------------------
    // ÚJ MUNKATÁRS MENTÉSE
    // --------------------------------------

    async function createUser(event) {

        event.preventDefault();

        const form = event.currentTarget;

        const button = form.querySelector('[type="submit"]');

        const errorBox = document.getElementById('employeeError');

        errorBox.classList.add('d-none');

        button.disabled = true;

        button.innerHTML = `
        <span class="spinner-border spinner-border-sm me-2"></span>
        Mentés...
    `;

        try {

            const data = Object.fromEntries(
                new FormData(form).entries()
            );

            const result = await request(API, {
                method: 'POST',
                body: JSON.stringify(data)
            });

            form.reset();

            bootstrap.Modal.getInstance(
                document.getElementById('employeeCreateModal')
            )?.hide();

            await loadUsers();

            console.log('Munkatárs sikeresen létrehozva:', result);

        } catch (error) {

            errorBox.textContent = error.message;

            errorBox.classList.remove('d-none');

        } finally {

            button.disabled = false;

            button.innerHTML = `
            <i class="bi bi-check-lg me-1"></i>
            Munkatárs mentése
        `;

        }

    }

    // --------------------------------------
    // NYILVÁNOS FÜGGVÉNYEK
    // --------------------------------------

    return {
        init,
        loadUsers,
        showDetails,
        openCreateModal
    };

})();

window.Colleagues = Colleagues;
