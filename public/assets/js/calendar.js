/* =========================================================
   XAKMAINTRA - ESEMÉNYEK ÉS NAPTÁR
   ========================================================= */

        let currentCalendarDate = new Date();
        let loadedEvents = [];


        // Kategóriák színei
        function getEventCategoryColor(category) {

            const colors = {
                'Megbeszélés': 'primary',
                'Rendezvény': 'success',
                'Képzés': 'info',
                'Határidő': 'warning',
                'Vállalati hír': 'danger'
            };

            return colors[category] || 'secondary';
        }

        // Dátum formázása
        function formatEventDate(dateString) {

            const [year, month, day] = String(dateString).split('-');

            return `${year}. ${month}. ${day}.`;
        }


        // Események betöltése
        async function loadEventsView(container) {

            try {

                const res = await authFetch('/events');

                if (!res.ok) {
                    throw new Error('Az események betöltése sikertelen.');
                }

                loadedEvents = await res.json();

                currentCalendarDate = new Date(
                    currentCalendarDate.getFullYear(),
                    currentCalendarDate.getMonth(),
                    1
                );

                renderEventsPage(container);

            } catch (error) {

                console.error(error);

                showViewError(
                    container,
                    error.message || 'Nem sikerült betölteni az eseményeket.'
                );
            }
        }


        // Teljes oldal megjelenítése
        function renderEventsPage(container) {

            const today = new Date();

            const todayString = [
                today.getFullYear(),
                String(today.getMonth() + 1).padStart(2, '0'),
                String(today.getDate()).padStart(2, '0')
            ].join('-');

            const upcomingEvents = loadedEvents.filter(ev =>
                ev.event_date >= todayString
            );

            container.innerHTML = `

        <!-- OLDAL FEJLÉC -->
        <div class="d-flex flex-wrap justify-content-between
                    align-items-center gap-3 mb-4">

            <div>
                <h4 class="fw-bold mb-1">
                    Események & Naptár
                </h4>

                <p class="text-muted small mb-0">
                    Vállalati események, megbeszélések és határidők kezelése.
                </p>
            </div>

            <button class="btn btn-accent rounded-3 px-3 py-2"
                    type="button"
                    data-bs-toggle="modal"
                    data-bs-target="#createEventModal">

                <i class="bi bi-plus-lg me-1"></i>
                Új esemény
            </button>

        </div>


        <!-- STATISZTIKÁK -->
        <div class="row g-3 mb-4">

            <div class="col-sm-6 col-xl-3">
                <div class="card border-0 shadow-sm p-3 h-100">
                    <div class="d-flex justify-content-between">
                        <div>
                            <div class="text-muted small">
                                Összes esemény
                            </div>

                            <h4 class="fw-bold mt-2 mb-0">
                                ${loadedEvents.length}
                            </h4>
                        </div>

                        <div class="event-stat-icon bg-primary-subtle text-primary">
                            <i class="bi bi-calendar3"></i>
                        </div>
                    </div>
                </div>
            </div>


            <div class="col-sm-6 col-xl-3">
                <div class="card border-0 shadow-sm p-3 h-100">
                    <div class="d-flex justify-content-between">
                        <div>
                            <div class="text-muted small">
                                Közelgő események
                            </div>

                            <h4 class="fw-bold mt-2 mb-0">
                                ${upcomingEvents.length}
                            </h4>
                        </div>

                        <div class="event-stat-icon bg-success-subtle text-success">
                            <i class="bi bi-calendar-check"></i>
                        </div>
                    </div>
                </div>
            </div>


            <div class="col-sm-6 col-xl-3">
                <div class="card border-0 shadow-sm p-3 h-100">
                    <div class="d-flex justify-content-between">
                        <div>
                            <div class="text-muted small">
                                Megbeszélések
                            </div>

                            <h4 class="fw-bold mt-2 mb-0">
                                ${loadedEvents.filter(e => e.category === 'Megbeszélés').length}
                            </h4>
                        </div>

                        <div class="event-stat-icon bg-info-subtle text-info">
                            <i class="bi bi-people"></i>
                        </div>
                    </div>
                </div>
            </div>


            <div class="col-sm-6 col-xl-3">
                <div class="card border-0 shadow-sm p-3 h-100">
                    <div class="d-flex justify-content-between">
                        <div>
                            <div class="text-muted small">
                                Határidők
                            </div>

                            <h4 class="fw-bold mt-2 mb-0">
                                ${loadedEvents.filter(e => e.category === 'Határidő').length}
                            </h4>
                        </div>

                        <div class="event-stat-icon bg-warning-subtle text-warning">
                            <i class="bi bi-clock-history"></i>
                        </div>
                    </div>
                </div>
            </div>

        </div>


        <!-- NAPTÁR ÉS ESEMÉNYLISTA -->
        <div class="row g-4">

            <!-- NAPTÁR -->
            <div class="col-xl-8">

                <div class="card border-0 shadow-sm p-3 p-lg-4 h-100">

                    <div class="d-flex flex-wrap justify-content-between
                                align-items-center gap-2 mb-4">

                        <h5 class="fw-bold mb-0"
                            id="calendarMonthLabel">
                        </h5>

                        <div class="d-flex align-items-center gap-2">

                            <button class="btn btn-light btn-sm border"
                                    id="calendarTodayBtn">
                                Ma
                            </button>

                            <button class="btn btn-light btn-sm border"
                                    id="calendarPrevBtn"
                                    aria-label="Előző hónap">
                                <i class="bi bi-chevron-left"></i>
                            </button>

                            <button class="btn btn-light btn-sm border"
                                    id="calendarNextBtn"
                                    aria-label="Következő hónap">
                                <i class="bi bi-chevron-right"></i>
                            </button>

                        </div>

                    </div>


                    <!-- NAPNEVEK -->
                    <div class="calendar-grid mb-2">

                        ${['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V']
                    .map(day => `
                                <div class="calendar-weekday">
                                    ${day}
                                </div>
                            `).join('')}

                    </div>


                    <!-- NAPTÁR CELLÁK -->
                    <div class="calendar-grid"
                         id="calendarGrid">
                    </div>


                    <!-- JELMAGYARÁZAT -->
                    <div class="d-flex flex-wrap gap-3 mt-4 pt-3 border-top">

                        <span class="small text-muted">
                            <i class="bi bi-circle-fill text-primary me-1"></i>
                            Megbeszélés
                        </span>

                        <span class="small text-muted">
                            <i class="bi bi-circle-fill text-success me-1"></i>
                            Rendezvény
                        </span>

                        <span class="small text-muted">
                            <i class="bi bi-circle-fill text-info me-1"></i>
                            Képzés
                        </span>

                        <span class="small text-muted">
                            <i class="bi bi-circle-fill text-warning me-1"></i>
                            Határidő
                        </span>

                    </div>

                </div>

            </div>


            <!-- KÖZELGŐ ESEMÉNYEK -->
            <div class="col-xl-4">

                <div class="card border-0 shadow-sm p-3 p-lg-4 h-100">

                    <div class="d-flex justify-content-between
                                align-items-center mb-3">

                        <h5 class="fw-bold mb-0">
                            Közelgő események
                        </h5>

                        <span class="badge bg-primary-subtle text-primary">
                            ${upcomingEvents.length}
                        </span>

                    </div>


                    <div id="upcomingEventsList"
                         class="d-flex flex-column gap-3">

                        ${renderUpcomingEvents(upcomingEvents)}

                    </div>

                </div>

            </div>

        </div>

    `;


            // Naptár kezelőgombok
            document.getElementById('calendarPrevBtn')
                .addEventListener('click', () => changeCalendarMonth(-1));

            document.getElementById('calendarNextBtn')
                .addEventListener('click', () => changeCalendarMonth(1));

            document.getElementById('calendarTodayBtn')
                .addEventListener('click', () => {

                    currentCalendarDate = new Date();

                    renderCalendarGrid();
                });


            renderCalendarGrid();
        }


        // ==========================================
        // NAPTÁR GENERÁLÁSA
        // ==========================================

        function renderCalendarGrid() {

            const grid = document.getElementById('calendarGrid');

            const monthLabel = document.getElementById('calendarMonthLabel');

            if (!grid || !monthLabel) return;


            const year = currentCalendarDate.getFullYear();

            const month = currentCalendarDate.getMonth();


            const monthNames = [
                'Január', 'Február', 'Március',
                'Április', 'Május', 'Június',
                'Július', 'Augusztus', 'Szeptember',
                'Október', 'November', 'December'
            ];


            monthLabel.textContent = `${year}. ${monthNames[month]}`;


            // Hónap első napja
            const firstDay = new Date(year, month, 1);

            // Hétfő = 0, vasárnap = 6
            const startOffset = (firstDay.getDay() + 6) % 7;


            const daysInMonth = new Date(year, month + 1, 0).getDate();


            const today = new Date();

            const todayString = [
                today.getFullYear(),
                String(today.getMonth() + 1).padStart(2, '0'),
                String(today.getDate()).padStart(2, '0')
            ].join('-');


            let html = '';


            // 6 soros, 42 cellás naptár
            for (let i = 0; i < 42; i++) {

                const date = new Date(
                    year,
                    month,
                    i - startOffset + 1
                );

                const cellYear = date.getFullYear();

                const cellMonth = date.getMonth();

                const day = date.getDate();


                const dateString = [
                    cellYear,
                    String(cellMonth + 1).padStart(2, '0'),
                    String(day).padStart(2, '0')
                ].join('-');


                const isCurrentMonth = cellMonth === month;

                const isToday = dateString === todayString;


                const dayEvents = loadedEvents.filter(ev =>
                    ev.event_date === dateString
                );


                html += `

            <div class="calendar-day
                        ${isCurrentMonth ? '' : 'calendar-other-month'}
                        ${isToday ? 'calendar-today' : ''}">

                <div class="d-flex justify-content-between
                            align-items-center mb-1">

                    <span class="calendar-day-number">
                        ${day}
                    </span>

                    ${isToday ? `
                        <span class="badge bg-primary"
                              style="font-size:0.55rem;">
                            Ma
                        </span>
                    ` : ''}

                </div>


                <div class="calendar-events">

  ${dayEvents.slice(0, 3).map(ev => {

                    const isNews = ev.source_type === 'news';

                    const color = getEventCategoryColor(ev.category);

                    return `

        <div class="calendar-event bg-${color}-subtle text-${color}
                    ${isNews ? 'calendar-news-event' : ''}"

             ${isNews ? `
                data-calendar-news-id="${escapeHTML(ev.source_id)}"
                role="button"
                tabindex="0"
             ` : ''}

             title="${escapeHTML(ev.title)}">

            <i class="bi ${isNews ? 'bi-newspaper' : 'bi-calendar-event'} me-1"></i>

            ${escapeHTML(String(ev.event_time || '').substring(0, 5))}
            ${escapeHTML(ev.title)}

        </div>

    `;

                }).join('')}

                    ${dayEvents.length > 3 ? `
                        <div class="text-muted"
                             style="font-size:0.65rem;">
                            +${dayEvents.length - 3} további
                        </div>
                    ` : ''}

                </div>

            </div>

        `;
            }


            grid.innerHTML = html;
        }


        // Hónapváltás
        function changeCalendarMonth(delta) {

            currentCalendarDate = new Date(
                currentCalendarDate.getFullYear(),
                currentCalendarDate.getMonth() + delta,
                1
            );

            renderCalendarGrid();
        }


        // ==========================================
        // KÖZELGŐ ESEMÉNYEK LISTÁJA
        // ==========================================

        function renderUpcomingEvents(events) {

            if (!events.length) {

                return `
            <div class="text-center py-5">

                <i class="bi bi-calendar2-x fs-1 text-muted"></i>

                <p class="text-muted small mt-3 mb-0">
                    Jelenleg nincs közelgő esemény vagy hír.
                </p>

            </div>
        `;
            }

            return events
                .slice()
                .sort((a, b) => {

                    const dateA = `${a.event_date} ${a.event_time}`;

                    const dateB = `${b.event_date} ${b.event_time}`;

                    return dateA.localeCompare(dateB);

                })
                .slice(0, 10)
                .map(ev => {

                    const isNews = ev.source_type === 'news';

                    const color = getEventCategoryColor(ev.category);

                    return `

                <div class="upcoming-event-item"

                    ${isNews ? `
                        data-calendar-news-id="${escapeHTML(ev.source_id)}"
                        role="button"
                        tabindex="0"
                    ` : ''}>

                    <div class="d-flex gap-3 align-items-start">

                        <!-- DÁTUM -->
                        <div class="event-date-box">

                            <strong>
                                ${escapeHTML(ev.event_date.substring(8, 10))}
                            </strong>

                            <span>
                                ${escapeHTML(ev.event_date.substring(5, 7))}.
                            </span>

                        </div>


                        <!-- TARTALOM -->
                        <div class="flex-grow-1 overflow-hidden">

                            <h6 class="fw-bold mb-1 text-break">
                                ${escapeHTML(ev.title)}
                            </h6>


                            <span class="badge bg-${color}-subtle text-${color}">
                                ${isNews
                            ? '<i class="bi bi-newspaper me-1"></i>Vállalati hír'
                            : escapeHTML(ev.category)
                        }
                            </span>


                            ${isNews && ev.news_category ? `
                                <div class="small text-muted mt-1">
                                    Kategória: ${escapeHTML(ev.news_category)}
                                </div>
                            ` : ''}


                            <div class="text-muted small mt-2">

                                <i class="bi bi-clock me-1"></i>

                                ${escapeHTML(ev.event_time.substring(0, 5))}

                            </div>


                            <div class="text-muted small mt-1">

                                <i class="bi ${isNews ? 'bi-newspaper' : 'bi-geo-alt'} me-1"></i>

                                ${escapeHTML(ev.location || 'Nincs megadva')}

                            </div>


                            ${!isNews && ev.description ? `
                                <p class="text-muted small mt-2 mb-0">
                                    ${escapeHTML(ev.description)}
                                </p>
                            ` : ''}


                            ${isNews ? `
                                <div class="text-danger small fw-semibold mt-2">
                                    Hír megnyitása
                                    <i class="bi bi-arrow-up-right"></i>
                                </div>
                            ` : ''}

                        </div>


                        <!-- TÖRLÉS CSAK ESEMÉNYNÉL -->
                        ${!isNews ? `

                            <button type="button"
                                    class="btn btn-sm btn-light text-danger border-0 flex-shrink-0"
                                    title="Esemény törlése"
                                    data-delete-event="${escapeHTML(ev.id)}">

                                <i class="bi bi-trash"></i>

                            </button>

                        ` : ''}

                    </div>

                </div>

            `;

                }).join('');
        }


        // ==========================================
        // VÁLLALATI HÍR MEGNYITÁSA NAPTÁRBÓL
        // ==========================================

        function openCalendarNews(newsId) {

            const item = loadedEvents.find(ev =>
                ev.source_type === 'news' &&
                String(ev.source_id) === String(newsId)
            );

            if (!item) return;


            // Modal adatainak feltöltése
            document.getElementById('modalNewsCategory').textContent =
                item.news_category || 'Vállalati hír';

            document.getElementById('modalNewsTitle').textContent =
                item.title;

            document.getElementById('modalNewsMeta').textContent =
                `Közzétéve: ${formatEventDate(item.event_date)} ${item.event_time}`;

            document.getElementById('modalNewsBody').textContent =
                item.description || 'Nincs megadva hírtartalom.';


            // Modal megnyitása
            bootstrap.Modal.getOrCreateInstance(
                document.getElementById('readNewsModal')
            ).show();

        }
        // ==========================================
        // NAPTÁR HÍREINEK KATTINTÁSA
        // ==========================================

        document.addEventListener('click', (e) => {

            const newsElement = e.target.closest(
                '[data-calendar-news-id]'
            );

            if (!newsElement) return;

            openCalendarNews(
                newsElement.dataset.calendarNewsId
            );

        });


        // Billentyűzetes kezelés
        document.addEventListener('keydown', (e) => {

            if (e.key !== 'Enter' && e.key !== ' ') return;

            const newsElement = e.target.closest(
                '[data-calendar-news-id]'
            );

            if (!newsElement) return;

            e.preventDefault();

            openCalendarNews(
                newsElement.dataset.calendarNewsId
            );

        });

        
        // ==========================================
        // ESEMÉNY TÖRLÉSE
        // ==========================================

        document.addEventListener('click', async (e) => {

            const deleteButton = e.target.closest('[data-delete-event]');

            if (!deleteButton) return;


            const eventId = deleteButton.dataset.deleteEvent;

            const event = loadedEvents.find(ev =>
                String(ev.id) === String(eventId)
            );

            if (!event) return;


            if (!confirm(`Biztosan törlöd ezt az eseményt?\n\n${event.title}`)) {
                return;
            }


            deleteButton.disabled = true;


            try {

                const res = await authFetch(`/events/${eventId}`, {
                    method: 'DELETE'
                });


                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'A törlés nem sikerült.');
                }


                loadedEvents = loadedEvents.filter(ev =>
                    String(ev.id) !== String(eventId)
                );


                renderEventsPage(document.getElementById('viewContainer'));


            } catch (error) {

                alert(error.message || 'Hiba történt a törlés során.');

                deleteButton.disabled = false;
            }

        });


        // ==========================================
        // ÚJ ESEMÉNY MENTÉSE
        // ==========================================

        document.getElementById('createEventForm')
            .addEventListener('submit', async (e) => {

                e.preventDefault();


                const button = e.target.querySelector(
                    'button[type="submit"]'
                );

                button.disabled = true;

                button.innerHTML = `
            <span class="spinner-border spinner-border-sm me-1"></span>
            Mentés...
        `;


                const eventData = {

                    title: document.getElementById('eventTitleInput').value.trim(),

                    event_date: document.getElementById('eventDateInput').value,

                    event_time: document.getElementById('eventTimeInput').value,

                    category: document.getElementById('eventCategoryInput').value,

                    location: document.getElementById('eventLocationInput').value.trim(),

                    description: document.getElementById('eventDescInput').value.trim()

                };


                try {

                    const res = await authFetch('/events', {

                        method: 'POST',

                        body: JSON.stringify(eventData)

                    });


                    const data = await res.json();


                    if (!res.ok) {

                        throw new Error(
                            data.error || 'Az esemény mentése nem sikerült.'
                        );
                    }


                    // Modal bezárása
                    bootstrap.Modal.getOrCreateInstance(
                        document.getElementById('createEventModal')
                    ).hide();


                    // Űrlap ürítése
                    e.target.reset();


                    // Friss adatok betöltése
                    await loadEventsView(
                        document.getElementById('viewContainer')
                    );


                    // Visszajelzés
                    const alertBox = document.createElement('div');

                    alertBox.className =
                        'alert alert-success alert-dismissible fade show mt-3';

                    alertBox.innerHTML = `
                <i class="bi bi-check-circle-fill me-2"></i>
                ${escapeHTML(data.message)}
                <button type="button"
                        class="btn-close"
                        data-bs-dismiss="alert"></button>
            `;


                    document.getElementById('viewContainer')
                        .prepend(alertBox);


                } catch (error) {

                    alert(error.message || 'Hálózati hiba történt.');

                } finally {

                    button.disabled = false;

                    button.innerHTML = `
                <i class="bi bi-check-lg me-1"></i>
                Esemény mentése
            `;

                }

            });

        const eventDateInput = document.getElementById('eventDateInput');

        const now = new Date();

        eventDateInput.value = [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, '0'),
            String(now.getDate()).padStart(2, '0')
        ].join('-');
