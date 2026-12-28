/* =========================================================
   XAKMAINTRA - VÁLLALATI HÍREK
   ========================================================= */

        function openNewsModal(newsId) {
            const item = loadedNewsItems.find(n => String(n.id) === String(newsId));
            if (!item) return;

            // Állapot mentése és a kártya borderének azonnali semlegesítése
            markNewsAsRead(newsId);
            const cardEl = document.getElementById(`news-card-${newsId}`);
            if (cardEl) {
                cardEl.classList.add('is-read');
                const unreadBadge = cardEl.querySelector('.unread-pill');
                if (unreadBadge) unreadBadge.remove();
            }

            // Modal adatainak feltöltése
            document.getElementById('modalNewsCategory').textContent = item.category;
            document.getElementById('modalNewsTitle').textContent = item.title;
            document.getElementById('modalNewsMeta').textContent = `Közzétéve: ${item.relativeTime}`;
            document.getElementById('modalNewsBody').textContent = item.content || item.excerpt;

            // Modal megnyitása
            const modal = new bootstrap.Modal(document.getElementById('readNewsModal'));
            modal.show();
        }

document.getElementById('createNewsForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const form = e.currentTarget;
    const title = document.getElementById('newsTitleInput').value.trim();
    const category = document.getElementById('newsCategoryInput').value;
    const content = document.getElementById('newsContentInput').value.trim();

    if (!title || !content) {
        alert('A cím és a hír tartalma kötelező.');
        return;
    }

    const submitButton = form.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
        const res = await authFetch('/news', {
            method: 'POST',
            body: JSON.stringify({ title, category, content })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.error || 'A hír mentése nem sikerült.');
        }

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById('createNewsModal')
        ).hide();

        form.reset();
        await loadRoute('news');

    } catch (error) {
        console.error('Hírmentési hiba:', error);
        alert(error.message || 'Hálózati hiba történt a hír mentésekor.');
    } finally {
        if (submitButton) submitButton.disabled = false;
    }
});
