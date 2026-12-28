/* =========================================================
   XAKMAINTRA - ALKALMAZÁS INDÍTÁSA
   ========================================================= */

document.addEventListener('DOMContentLoaded', async () => {
    try {
        const res = await fetch(`${API_BASE_URL}/auth/me`, {
            credentials: 'include'
        });

        if (res.ok) {
            showAppView();
        } else {
            showAuthView();
        }
    } catch (error) {
        console.error('Munkamenet ellenőrzési hiba:', error);
        showAuthView();
    }
});
