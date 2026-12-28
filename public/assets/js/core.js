/* =========================================================
   XAKMAINTRA - KÖZÖS KONFIGURÁCIÓ ÉS SEGÉDFÜGGVÉNYEK
   ========================================================= */

const API_BASE_URL = 'http://localhost:3000/api';

let loadedNewsItems = [];
const READ_NEWS_KEY = 'xakmaintra_read_news_ids';

        function escapeHTML(value) {
            return String(value ?? '').replace(/[&<>"']/g, char => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
            })[char]);
        }

        function safeBootstrapColor(value) {
            const allowed = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'];
            return allowed.includes(value) ? value : 'primary';
        }

        function showViewError(container, message = 'Az oldal betöltése nem sikerült.') {
            if (container) container.innerHTML =
                `<div class="alert alert-danger" role="alert">${escapeHTML(message)}</div>`;
        }

        function updateUnreadNewsBadge() {
            const badge = document.getElementById('unreadNewsBadge');
            if (!badge) return;
            const readIds = getReadNewsIds();
            const count = loadedNewsItems.filter(item => !readIds.some(id => String(id) === String(item.id))).length;
            badge.textContent = String(count);
            badge.classList.toggle('d-none', count === 0);
        }

        function setActiveRoute(route) {
            document.querySelectorAll('[data-route]').forEach(link => {
                link.classList.toggle('active', link.dataset.route === route);
            });
        }

        async function authFetch(endpoint, options = {}) {
            const headers = new Headers(options.headers || {});
            if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
                headers.set('Content-Type', 'application/json');
            }
            const res = await fetch(`${API_BASE_URL}${endpoint}`, {
                ...options, credentials: 'include', headers
            });
            if (res.status === 401 || res.status === 403) {
                showAuthView();
                throw new Error('A munkamenet lejárt. Jelentkezz be újra.');
            }
            return res;
        }

        function getReadNewsIds() {
            try {
                return JSON.parse(localStorage.getItem(READ_NEWS_KEY)) || [];
            } catch {
                return [];
            }
        }

        function markNewsAsRead(id) {
            const readIds = getReadNewsIds();
            if (!readIds.includes(id)) {
                readIds.push(id);
                localStorage.setItem(READ_NEWS_KEY, JSON.stringify(readIds));
            }
            updateUnreadNewsBadge();
        }
