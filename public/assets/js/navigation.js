/* =========================================================
   XAKMAINTRA - NAVIGÁCIÓ ÉS OLDALBETÖLTÉS
   ========================================================= */

        // ==========================================
        // NAVIGÁCIÓ ÉS NÉZETEK BETÖLTÉSE (loadRoute)
        // ==========================================
        document.querySelectorAll('[data-route]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const route = link.dataset.route;
                setActiveRoute(route);
                loadRoute(route);
                const sidebar = document.getElementById('intranetSidebar');
                if (window.innerWidth < 992 && sidebar && sidebar.classList.contains('show')) {
                    bootstrap.Offcanvas.getOrCreateInstance(sidebar).hide();
                }
            });
        });

        async function loadRoute(route) {
            const container = document.getElementById('viewContainer');
            setActiveRoute(route);
            container.innerHTML = '<div class="text-muted small" role="status">Betöltés...</div>';

            try {
                if (route === 'dashboard') {
                    const res = await authFetch('/dashboard');
                    const data = await res.json();

                    document.getElementById('sidebarUserName').textContent = data.currentUser.fullName;
                    document.getElementById('sidebarUserRole').textContent = data.currentUser.role;
                    document.getElementById('sidebarUserAvatar').src = data.currentUser.avatarUrl;

                    const badge = document.getElementById('unreadNewsBadge');
                    badge.textContent = data.header.unreadNewsCount;
                    badge.classList.toggle('d-none', Number(data.header.unreadNewsCount) === 0);

                    container.innerHTML = `
                        <div class="d-flex justify-content-between align-items-center mb-4">
                            <div>
                                <h4 class="fw-bold mb-1">Jó reggelt, ${escapeHTML(data.header.greetingName)}! 👋</h4>
                                <p class="text-muted small mb-0">${escapeHTML(data.header.currentDateFormatted)}</p>
                            </div>
                        </div>
                        <div class="row g-3 mb-4">
                            <div class="col-sm-6 col-xl-3"><div class="card p-3"><div class="text-muted small">Szabadság</div><div class="fs-5 fw-bold">${escapeHTML(data.stats.vacationDays)} nap</div></div></div>
                            <div class="col-sm-6 col-xl-3"><div class="card p-3"><div class="text-muted small">Nyitott feladatok</div><div class="fs-5 fw-bold">${escapeHTML(data.stats.openTasks)} db</div></div></div>
                            <div class="col-sm-6 col-xl-3"><div class="card p-3"><div class="text-muted small">IT Hibajegyek</div><div class="fs-5 fw-bold">${escapeHTML(data.stats.inProgressTickets)} aktív</div></div></div>
                            <div class="col-sm-6 col-xl-3"><div class="card p-3"><div class="text-muted small">Irodában ma</div><div class="fs-5 fw-bold">${escapeHTML(data.stats.inOfficeCount)} fő</div></div></div>
                        </div>
                        <div class="card p-4">
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <h5 class="fw-bold mb-0">Friss közlemények</h5>
                                <a href="#" onclick="loadRoute('news'); return false;" class="small text-decoration-none">Összes megtekintése &rarr;</a>
                            </div>
                            ${data.announcements.map(a => `
                                <div class="border-bottom py-2">
                                    <span class="badge bg-${safeBootstrapColor(a.badgeColor)}-subtle text-${safeBootstrapColor(a.badgeColor)}">${escapeHTML(a.category)}</span>
                                    <h6 class="fw-semibold mt-1 mb-1">${escapeHTML(a.title)}</h6>
                                    <p class="text-muted small mb-0">${escapeHTML(a.excerpt)}</p>
                                </div>
                            `).join('')}
                        </div>
                    `;
                } else if (route === 'news') {
                    const res = await authFetch('/news');
                    loadedNewsItems = await res.json();
                    const readIds = getReadNewsIds();

                    updateUnreadNewsBadge();

                    container.innerHTML = `
                        <div class="d-flex justify-content-between align-items-center mb-4">
                            <div>
                                <h4 class="fw-bold mb-1">Vállalati hírek</h4>
                                <p class="text-muted small mb-0">Kattints bármelyik bejegyzésre a teljes tartalom megnyitásához.</p>
                            </div>
                            <button class="btn btn-accent btn-sm px-3 py-2 rounded-3" data-bs-toggle="modal" data-bs-target="#createNewsModal">
                                <i class="bi bi-plus-lg me-1"></i> Új hír közzététele
                            </button>
                        </div>
                        <div class="row g-3">
                            ${loadedNewsItems.map(n => {
                        const isRead = readIds.some(id => String(id) === String(n.id));
                        return `
                                    <div class="col-12">
                                        <div id="news-card-${escapeHTML(n.id)}"
                                             class="card news-card p-4 ${isRead ? 'is-read' : ''}"
                                             data-news-id="${escapeHTML(n.id)}" role="button" tabindex="0">
                                            <div class="d-flex justify-content-between align-items-center mb-2">
                                                <div class="d-flex align-items-center gap-2">
                                                    <span class="badge bg-${safeBootstrapColor(n.badge_color)}-subtle text-${safeBootstrapColor(n.badge_color)}">
                                                        ${escapeHTML(n.category)}
                                                    </span>
                                                    ${!isRead ? '<span class="badge bg-primary unread-pill" style="font-size: 0.65rem;">Új</span>' : ''}
                                                </div>
                                                <small class="text-muted">${escapeHTML(n.relativeTime)}</small>
                                            </div>
                                            <h5 class="news-title fw-bold mb-2">${escapeHTML(n.title)}</h5>
                                            <p class="text-muted small mb-3">${escapeHTML(n.excerpt)}</p>
                                            <div class="d-flex align-items-center text-primary small fw-medium">
                                                <span>Teljes hír elolvasása</span>
                                                <i class="bi bi-arrow-right ms-1"></i>
                                            </div>
                                        </div>
                                    </div>
                                `;
                    }).join('')}
                        </div>
                    `;
                    container.querySelectorAll('[data-news-id]').forEach(card => {
                        const open = () => openNewsModal(card.dataset.newsId);
                        card.addEventListener('click', open);
                        card.addEventListener('keydown', event => {
                            if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                open();
                            }
                        });
                    });
                } else if (route === 'events') {
                    await loadEventsView(container);

                } else if (route === 'colleagues') {
                    const res = await authFetch('/colleagues');
                    const users = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">Munkatársak</h4><div class="row g-3">` + users.map(u => `
                        <div class="col-md-4"><div class="card p-3"><strong>${escapeHTML(u.name)}</strong><div class="small text-primary">${escapeHTML(u.role)} (${escapeHTML(u.department)})</div><div class="small text-muted">${escapeHTML(u.email)}</div></div></div>
                    `).join('') + `</div>`;
                } else if (route === 'leave') {
                    const res = await authFetch('/leave');
                    const data = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">Szabadságigénylés</h4><p>Elérhető keret: <strong>${escapeHTML(data.remainingDays)} nap</strong></p>`;
                } else if (route === 'documents') {
                    const res = await authFetch('/documents');
                    const docs = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">Dokumentumtár</h4>` + docs.map(d => `
                        <div class="card p-3 mb-2"><i class="bi bi-file-earmark-pdf text-danger me-2"></i>${escapeHTML(d.title)} (${escapeHTML(d.category)})</div>
                    `).join('');
                } else if (route === 'helpdesk') {
                    const res = await authFetch('/helpdesk');
                    const { tickets, tasks } = await res.json();
                    container.innerHTML = `<h4 class="fw-bold mb-3">IT Helpdesk & Feladatok</h4><h6>Hibajegyek: ${tickets.length} db • Feladatok: ${tasks.length} db</h6>`;
                }
            } catch (err) {
                console.log('Oldalbetöltési hiba:', err);
                if (err.message !== 'A munkamenet lejárt. Jelentkezz be újra.') {
                    showViewError(container, err.message || 'Az oldal betöltése közben hiba történt.');
                }
            }
        }
