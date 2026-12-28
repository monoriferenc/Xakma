/* =========================================================
   XAKMAINTRA - ÚJ IGÉNYLÉS
   ========================================================= */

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
                bootstrap.Modal.getOrCreateInstance(document.getElementById('newRequestModal')).hide();
                e.target.reset();
                loadRoute('dashboard');
            }
        });
