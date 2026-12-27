
        const API_BASE_URL = 'http://localhost:3000/api';

        // ==========================================
        // NÉZETVÁLTÁS (Auth vs. Portál)
        // ==========================================
        function showAuthView(logoutMessage = '') {
            document.getElementById('appView').classList.add('d-none');
            document.getElementById('authView').classList.remove('d-none');

            const successAlert = document.getElementById('authSuccessAlert');
            if (logoutMessage) {
                successAlert.textContent = logoutMessage;
                successAlert.classList.remove('d-none');
            } else {
                successAlert.classList.add('d-none');
            }
        }

        function showAppView() {
            document.getElementById('authView').classList.add('d-none');
            document.getElementById('appView').classList.remove('d-none');
            loadRoute('dashboard');
        }

        // ==========================================
        // HITELESÍTETT FETCH (Session süti küldéssel)
        // ==========================================
        async function authFetch(endpoint, options = {}) {
            const res = await fetch(`${API_BASE_URL}${endpoint}`, {
                ...options,
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    ...(options.headers || {})
                }
            });

            if (res.status === 401 || res.status === 403) {
                showAuthView();
                throw new Error('Bejelentkezés szükséges');
            }
            return res;
        }

        // ==========================================
        // FÜLVÁLTÓ (Bejelentkezés / Regisztráció)
        // ==========================================
        const tabLoginBtn = document.getElementById('tabLoginBtn');
        const tabRegisterBtn = document.getElementById('tabRegisterBtn');
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');
        const authErrorAlert = document.getElementById('authErrorAlert');

        tabLoginBtn.addEventListener('click', () => {
            tabLoginBtn.classList.add('active'); tabLoginBtn.classList.remove('text-muted');
            tabRegisterBtn.classList.remove('active'); tabRegisterBtn.classList.add('text-muted');
            loginForm.classList.remove('d-none'); registerForm.classList.add('d-none');
            authErrorAlert.classList.add('d-none');
            document.getElementById('authSuccessAlert').classList.add('d-none');
        });

        tabRegisterBtn.addEventListener('click', () => {
            tabRegisterBtn.classList.add('active'); tabRegisterBtn.classList.remove('text-muted');
            tabLoginBtn.classList.remove('active'); tabLoginBtn.classList.add('text-muted');
            registerForm.classList.remove('d-none'); loginForm.classList.add('d-none');
            authErrorAlert.classList.add('d-none');
            document.getElementById('authSuccessAlert').classList.add('d-none');
        });

        // ==========================================
        // 1. BEJELENTKEZÉS ŰRLAP
        // ==========================================
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('loginSubmitBtn');
            authErrorAlert.classList.add('d-none');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Bejelentkezés...';

            try {
                const res = await fetch(`${API_BASE_URL}/auth/login`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: document.getElementById('loginEmail').value,
                        password: document.getElementById('loginPassword').value
                    })
                });

                const data = await res.json();
                if (!res.ok) {
                    authErrorAlert.textContent = data.error || 'Sikertelen bejelentkezés!';
                    authErrorAlert.classList.remove('d-none');
                    return;
                }

                showAppView();
            } catch (err) {
                authErrorAlert.textContent = 'Nem sikerült csatlakozni a szerverhez!';
                authErrorAlert.classList.remove('d-none');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Bejelentkezés';
            }
        });

        // ==========================================
        // 2. REGISZTRÁCIÓ ŰRLAP
        // ==========================================
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('regSubmitBtn');
            authErrorAlert.classList.add('d-none');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Fiók létrehozása...';

            try {
                const res = await fetch(`${API_BASE_URL}/auth/register`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        lastName: document.getElementById('regLastName').value,
                        firstName: document.getElementById('regFirstName').value,
                        email: document.getElementById('regEmail').value,
                        department: document.getElementById('regDepartment').value,
                        role: document.getElementById('regRole').value,
                        birthday: document.getElementById('regBirthday').value,
                        password: document.getElementById('regPassword').value
                    })
                });

                const data = await res.json();
                if (!res.ok) {
                    authErrorAlert.textContent = data.error || 'Sikertelen regisztráció!';
                    authErrorAlert.classList.remove('d-none');
                    return;
                }

                registerForm.reset();
                showAppView();
            } catch (err) {
                authErrorAlert.textContent = 'Szerver hiba történt a regisztráció során.';
                authErrorAlert.classList.remove('d-none');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Fiók létrehozása';
            }
        });

        // ==========================================
        // 3. KIJELENTKEZÉS (Modal megerősítés után)
        // ==========================================
        document.getElementById('confirmLogoutBtn').addEventListener('click', async () => {
            try {
                await fetch(`${API_BASE_URL}/auth/logout`, {
                    method: 'POST',
                    credentials: 'include'
                });
            } finally {
                const modalEl = document.getElementById('logoutConfirmModal');
                const modal = bootstrap.Modal.getInstance(modalEl);
                if (modal) modal.hide();

                showAuthView('Sikeresen kijelentkeztél a fiókodból.');
            }
        });

        // ==========================================
        // 4. NAVIGÁCIÓ ÉS DINAMIKUS NÉZETEK BETÖLTÉSE
        // ==========================================
        document.querySelectorAll('[data-route]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const route = link.dataset.route;
                document.querySelectorAll('[data-route]').forEach(el => el.classList.remove('active'));
                link.classList.add('active');
                loadRoute(route);
            });
        });

        async function loadRoute(route) {
            const container = document.getElementById('viewContainer');
            container.innerHTML = '<div class="text-muted small">Betöltés...</div>';

            try {
                if (route === 'dashboard') {
                    const res = await authFetch('/dashboard');
                    const data = await res.json();

                    document.getElementById('sidebarUserName').textContent = data.currentUser.fullName;
                    document.getElementById('sidebarUserRole').textContent = data.currentUser.role;
                    document.getElementById('sidebarUserAvatar').src = data.currentUser.avatarUrl;

                    const badge = document.getElementById('unreadNewsBadge');
                    badge.textContent = data.header.unreadNewsCount;
                    badge.classList.toggle('d-none', data.header.unreadNewsCount === 0);

                    container.innerHTML = `
                        <div class="d-flex justify-content-between align-items-center mb-4">
                            <div>
                                <h4 class="fw-bold mb-1">Jó reggelt, ${data.header.greetingName}! 👋</h4>
                                <p class="text-muted small mb-0">${data.header.currentDateFormatted}</p>
                            </div>
                        </div>
                        <div class="row g-3 mb-4">
                            <div class="col-sm-6 col-xl-3"><div class="card p-3"><div class="text-muted small">Szabadság</div><div class="fs-5 fw-bold">${data.stats.vacationDays} nap</div></div></div>
                            <div class="col-sm-6 col-xl-3"><div class="card p-3"><div class="text-muted small">Nyitott feladatok</div><div class="fs-5 fw-bold">${data.stats.openTasks} db</div></div></div>
                            <div class="col-sm-6 col-xl-3"><div class="card p-3"><div class="text-muted small">IT Hibajegyek</div><div class="fs-5 fw-bold">${data.stats.inProgressTickets} aktív</div></div></div>
                            <div class="col-sm-6 col-xl-3"><div class="card p-3"><div class="text-muted small">Irodában ma</div><div class="fs-5 fw-bold">${data.stats.inOfficeCount} fő</div></div></div>
                        </div>
                        <div class="card p-4">
                            <h5 class="fw-bold mb-3">Friss közlemények</h5>
                            ${data.announcements.map(a => `
                                <div class="border-bottom py-2">
                                    <span class="badge bg-${a.badgeColor}-subtle text-${a.badgeColor}">${a.category}</span>
                                    <h6 class="fw-semibold mt-1 mb-1">${a.title}</h6>
                                    <p class="text-muted small mb-0">${a.excerpt}</p>
                                </div>
                            `).join('')}
                        </div>
                    `;
                } else if (route === 'news') {
                    const res = await authFetch('/news');
                    const items = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">Vállalati hírek</h4>` + items.map(n => `
                        <div class="card p-3 mb-3">
                            <span class="badge bg-primary-subtle text-primary align-self-start">${n.category}</span>
                            <h5 class="fw-bold mt-2">${n.title}</h5>
                            <p class="text-muted mb-0">${n.content || n.excerpt}</p>
                        </div>
                    `).join('');
                } else if (route === 'events') {
                    const res = await authFetch('/events');
                    const items = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">Események & Naptár</h4>` + items.map(ev => `
                        <div class="card p-3 mb-2"><strong>${ev.title}</strong> – ${ev.event_date.split('T')[0]} (${ev.location})</div>
                    `).join('');
                } else if (route === 'colleagues') {
                    const res = await authFetch('/colleagues');
                    const users = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">Munkatársak</h4><div class="row g-3">` + users.map(u => `
                        <div class="col-md-4"><div class="card p-3"><strong>${u.name}</strong><div class="small text-primary">${u.role} (${u.department})</div><div class="small text-muted">${u.email}</div></div></div>
                    `).join('') + `</div>`;
                } else if (route === 'leave') {
                    const res = await authFetch('/leave');
                    const data = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">Szabadságigénylés</h4><p>Elérhető keret: <strong>${data.remainingDays} nap</strong></p>`;
                } else if (route === 'documents') {
                    const res = await authFetch('/documents');
                    const docs = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">Dokumentumtár</h4>` + docs.map(d => `
                        <div class="card p-3 mb-2"><i class="bi bi-file-earmark-pdf text-danger me-2"></i>${d.title} (${d.category})</div>
                    `).join('');
                } else if (route === 'helpdesk') {
                    const res = await authFetch('/helpdesk');
                    const { tickets, tasks } = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">IT Helpdesk & Feladatok</h4><h6>Hibajegyek: ${tickets.length} db • Feladatok: ${tasks.length} db</h6>`;
                }
            } catch (err) {
                console.error(err);
            }
        }

        // Új igénylés beküldése
        document.getElementById('newRequestForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const res = await authFetch('/requests', {
                method: 'POST',
                body: JSON.stringify({
                    type: document.getElementById('requestType').value,
                    subject: document.getElementById('requestSubject').value.trim(),
                    description: document.getElementById('requestDescription').value.trim()
                })
            });
            if (res.ok) {
                bootstrap.Modal.getInstance(document.getElementById('newRequestModal')).hide();
                e.target.reset();
                loadRoute('dashboard');
            }
        });

        // ==========================================
        // MUNKAMENET ELLENŐRZÉSE OLDALBETÖLTÉSKOR
        // ==========================================
        document.addEventListener('DOMContentLoaded', async () => {
            try {
                const res = await fetch(`${API_BASE_URL}/auth/me`, { credentials: 'include' });
                if (res.ok) {
                    showAppView();
                } else {
                    showAuthView();
                }
            } catch (err) {
                showAuthView();
            }
        });
    