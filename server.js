// server.js
const fs = require('fs');
const express = require('express');
const app = express();
const cors = require('cors');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const path = require('path');
const mysql = require('mysql2');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: true,
    credentials: true
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// ADATBÁZIS KAPCSOLAT (Minta alapján)
// ==========================================
const kapcsolat = () => {
    return mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'xakmaintra'
    });
};

// ==========================================
// SESSION KONFIGURÁCIÓ
// ==========================================
app.use(session({
    secret: process.env.SESSION_SECRET || 'xakmaintra-session-titkos-kulcs-2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Helyi fejlesztésnél (HTTP) false
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000 // 1 nap
    }
}));

// ==========================================
// AUTENTIKÁCIÓS ÉS JOGOSULTSÁGI MIDDLEWARE-EK
// ==========================================
function requireLogin(req, res, next) {
    if (req.session && req.session.user) {
        return next();
    }
    // API kérés esetén 401 JSON választ adunk, egyébként átirányítunk
    if (req.path.startsWith('/api/')) {
        return res.status(401).json({ error: 'Bejelentkezés szükséges!' });
    }
    res.redirect('/');
}

function requireAdmin(req, res, next) {
    const userId = req.session?.user?.id;
    if (!userId) {
        return res.status(401).json({ error: 'Hiányzó munkamenet.' });
    }

    const connection = kapcsolat();
    connection.connect();

    connection.query('SELECT role FROM users WHERE id = ?', [userId], (error, result) => {
        connection.end();
        if (error) {
            console.error('Adatbázis hiba:', error);
            return res.status(500).json({ error: 'Szerverhiba a jogosultság ellenőrzésekor.' });
        }
        // HR Vezető vagy Admin szerepkör engedélyezése
        if (result && result.length > 0 && (result[0].role === 'HR Vezető' || result[0].role === 'Admin')) {
            return next();
        }
        return res.status(403).json({ error: 'Hozzáférés megtagadva: Csak HR Vezető vagy Admin léphet be.' });
    });
}

// ==========================================
// SEGÉDFÜGGVÉNYEK
// ==========================================
function formatHungarianDate(date = new Date()) {
    const days = ['Vasárnap', 'Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat'];
    const months = ['január', 'február', 'március', 'április', 'május', 'június', 'július', 'augusztus', 'szeptember', 'október', 'november', 'december'];
    return `${date.getFullYear()}. ${months[date.getMonth()]} ${date.getDate()}., ${days[date.getDay()]}`;
}

function formatHungarianBirthday(dateInput) {
    if (!dateInput) return '';
    const months = ['Január', 'Február', 'Március', 'Április', 'Május', 'Június', 'Július', 'Augusztus', 'Szeptember', 'Október', 'November', 'December'];
    if (typeof dateInput === 'string' && dateInput.includes('-')) {
        const parts = dateInput.split('T')[0].split('-');
        return `${months[parseInt(parts[1], 10) - 1]} ${parseInt(parts[2], 10)}.`;
    }
    const d = new Date(dateInput);
    return `${months[d.getMonth()]} ${d.getDate()}.`;
}

function formatRelativeTime(date) {
    const diffHours = Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60));
    if (diffHours < 1) return 'Nemrég';
    if (diffHours < 24) return `${diffHours} órája`;
    if (diffHours < 48) return 'Tegnap';
    return `${Math.floor(diffHours / 24)} napja`;
}

function buildAvatarUrl(name) {
    return "https://ui-avatars.com" + encodeURIComponent(name) + "&background=eef2ff&color=4f46e5&size=128&bold=true";
}

// ==========================================
// REGISZTRÁCIÓ, BEJELENTKEZÉS, KIJELENTKEZÉS
// ==========================================

// Regisztráció
app.post('/api/auth/register', async (req, res) => {
    const { firstName, lastName, email, password, department, role, birthday } = req.body;

    if (!firstName || !lastName || !email || !password || !department || !role) {
        return res.status(400).json({ error: 'Minden kötelező mezőt ki kell tölteni!' });
    }

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const connection = kapcsolat();
        connection.connect();

        const sqlQuery = `
            INSERT INTO users (first_name, last_name, email, password_hash, department, role, birthday) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;

        connection.query(
            sqlQuery,
            [firstName.trim(), lastName.trim(), email.trim(), hashedPassword, department.trim(), role.trim(), birthday || null],
            (error, result) => {
                connection.end();
                if (error) {
                    if (error.code === 'ER_DUP_ENTRY') {
                        return res.status(409).json({ error: 'Ez az e-mail cím már regisztrálva van!' });
                    }
                    return res.status(500).json({ error: 'Hiba lépett fel a regisztráció során.', details: error.message });
                }

                // Automatikus beléptetés sessionbe
                req.session.user = {
                    id: result.insertId,
                    email: email.trim(),
                    role: role.trim()
                };

                res.status(201).json({
                    message: 'Sikeres regisztráció!',
                    user: req.session.user
                });
            }
        );
    } catch (err) {
        res.status(500).json({ error: 'Hiba történt a jelszó titkosítása során.' });
    }
});

// Bejelentkezés
app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Az e-mail cím és a jelszó megadása kötelező!' });
    }

    const connection = kapcsolat();
    connection.connect();

    connection.query('SELECT * FROM users WHERE email = ?', [email.trim()], async (error, results) => {
        connection.end();

        if (error) {
            return res.status(500).json({ error: 'Adatbázis hiba a lekérés során.' });
        }

        if (results.length > 0) {
            const user = results[0];
            const isMatch = await bcrypt.compare(password, user.password_hash);

            if (isMatch) {
                req.session.user = {
                    id: user.id,
                    email: user.email,
                    role: user.role
                };

                return res.status(200).json({
                    message: 'Sikeres bejelentkezés!',
                    user: req.session.user
                });
            } else {
                return res.status(401).json({ error: 'Helytelen jelszó!' });
            }
        } else {
            return res.status(401).json({ error: 'Felhasználó nem található!' });
        }
    });
});

// Kijelentkezés
app.post('/api/auth/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'Hiba a kijelentkezés során.' });
        }
        res.clearCookie('connect.sid');
        res.json({ message: 'Sikeres kijelentkezés!' });
    });
});

// Aktuális munkamenet lekérdezése (oldal újratöltéskor)
app.get('/api/auth/me', requireLogin, (req, res) => {
    res.json({ user: req.session.user });
});

// ==========================================
// DINAMIKUS MENÜ (menu.json-ból)
// ==========================================
app.get('/api/menu', requireLogin, (req, res) => {
    fs.readFile(path.join(__dirname, 'menu.json'), 'utf8', (err, rawData) => {
        if (err) {
            return res.status(500).json({ error: 'Nem sikerült beolvasni a menu.json fájlt.' });
        }

        const menuConfig = JSON.parse(rawData);
        const connection = kapcsolat();
        connection.connect();

        connection.query('SELECT role, unread_news_count FROM users WHERE id = ?', [req.session.user.id], (dbErr, results) => {
            connection.end();
            if (dbErr || results.length === 0) {
                return res.status(500).json({ error: 'Felhasználói adatok lekérése sikertelen.' });
            }

            const user = results[0];
            const filteredSections = menuConfig.sections.map(section => ({
                title: section.title,
                items: section.items
                    .filter(item => !item.requiredRole || item.requiredRole === user.role)
                    .map(item => ({
                        ...item,
                        badgeCount: item.badgeType === 'unread_news' ? (user.unread_news_count || 0) : 0
                    }))
            })).filter(section => section.items.length > 0);

            res.json({ sections: filteredSections });
        });
    });
});

// ==========================================
// VÉDETT INTRANET VÉGPONTOK
// ==========================================

// Új hír létrehozása (POST /api/news)
app.post('/api/news', requireLogin, (req, res) => {
    const { title, category, content, isPinned } = req.body;

    if (!title || !category || !content) {
        return res.status(400).json({ error: 'A cím, kategória és tartalom megadása kötelező!' });
    }

    const badgeMap = {
        'Általános': 'secondary',
        'HR & Szabályzat': 'primary',
        'IT & Biztonság': 'success',
        'Rendezvény': 'info'
    };
    const badgeColor = badgeMap[category] || 'primary';
    const excerpt = content.length > 140 ? content.substring(0, 140) + '...' : content;

    const connection = kapcsolat();
    connection.connect();

    const sql = 'INSERT INTO announcements (category, badge_color, title, excerpt, content) VALUES (?, ?, ?, ?, ?)';
    connection.query(sql, [category, badgeColor, title.trim(), excerpt, content.trim()], (err, result) => {
        connection.end();
        if (err) {
            return res.status(500).json({ error: 'Nem sikerült menteni a hírt.' });
        }
        res.status(201).json({ message: 'Hír sikeresen közzétéve!', id: result.insertId });
    });
});

// 1. Irányítópult adatok
app.get('/api/dashboard', requireLogin, (req, res) => {
    const uid = req.session.user.id;
    const connection = kapcsolat();
    connection.connect();

    const sql = `
        SELECT 
            (SELECT JSON_OBJECT('firstName', first_name, 'lastName', last_name, 'role', role, 'vacationDays', remaining_vacation_days, 'unreadNotifications', unread_notifications, 'unreadNewsCount', unread_news_count) FROM users WHERE id = ?) AS userData,
            (SELECT COUNT(*) FROM tasks WHERE user_id = ? AND status = 'open') AS openTasks,
            (SELECT COUNT(*) FROM it_tickets WHERE user_id = ? AND status != 'closed') AS inProgressTickets,
            (SELECT COUNT(*) FROM attendance WHERE work_date = CURDATE() AND location = 'office') AS inOfficeCount
    `;

    connection.query(sql, [uid, uid, uid], (err, statsRows) => {
        if (err) {
            connection.end();
            return res.status(500).json({ error: 'Hiba a statisztikák lekérésekor.' });
        }

        const statsRow = statsRows[0];
        const user = typeof statsRow.userData === 'string' ? JSON.parse(statsRow.userData) : statsRow.userData;
        const fullName = `${user.lastName} ${user.firstName}`;

        connection.query('SELECT id, category, badge_color AS badgeColor, title, excerpt, created_at AS createdAt FROM announcements ORDER BY created_at DESC LIMIT 3', (err2, announcements) => {
            connection.query('SELECT id, title, icon, color, action_type AS actionType, url FROM quick_links ORDER BY sort_order ASC', (err3, quickLinks) => {
                connection.query(`
                    SELECT id, CONCAT(last_name, ' ', first_name) AS name, department, birthday
                    FROM users WHERE birthday IS NOT NULL
                    ORDER BY CASE WHEN DATE_FORMAT(birthday, '%m-%d') >= DATE_FORMAT(CURDATE(), '%m-%d') THEN 0 ELSE 1 END, DATE_FORMAT(birthday, '%m-%d') ASC
                    LIMIT 3
                `, (err4, birthdays) => {
                    connection.end();

                    res.json({
                        currentUser: {
                            fullName,
                            role: user.role,
                            avatarUrl: buildAvatarUrl(fullName)
                        },
                        header: {
                            greetingName: user.firstName,
                            currentDateFormatted: formatHungarianDate(),
                            unreadNotifications: user.unreadNotifications,
                            unreadNewsCount: user.unreadNewsCount
                        },
                        stats: {
                            vacationDays: user.vacationDays,
                            openTasks: statsRow.openTasks,
                            inProgressTickets: statsRow.inProgressTickets,
                            inOfficeCount: statsRow.inOfficeCount
                        },
                        announcements: (announcements || []).map(a => ({ ...a, relativeTime: formatRelativeTime(a.createdAt) })),
                        quickLinks: quickLinks || [],
                        upcomingBirthdays: (birthdays || []).map(b => ({
                            ...b,
                            date: formatHungarianBirthday(b.birthday),
                            avatarUrl: buildAvatarUrl(b.name)
                        }))
                    });
                });
            });
        });
    });
});

// 2. Vállalati hírek
app.get('/api/news', requireLogin, (req, res) => {
    const connection = kapcsolat();
    connection.connect();
    connection.query('SELECT * FROM announcements ORDER BY created_at DESC', (err, rows) => {
        if (err) {
            connection.end();
            return res.status(500).json({ error: 'Hiba a hírek lekérésekor.' });
        }
        connection.query('UPDATE users SET unread_news_count = 0 WHERE id = ?', [req.session.user.id], () => {
            connection.end();
            res.json(rows.map(r => ({ ...r, relativeTime: formatRelativeTime(r.created_at) })));
        });
    });
});

// 3. Események
// ==========================================
// ESEMÉNYEK API
// ==========================================

// ==========================================
// 3. ESEMÉNYEK & NAPTÁR API
// ==========================================


// Összes esemény lekérése
app.get('/api/events', requireLogin, (req, res) => {

    const connection = kapcsolat();

    connection.connect((connectError) => {

        if (connectError) {
            console.error('MySQL kapcsolat hiba:', connectError);

            return res.status(500).json({
                error: 'Nem sikerült kapcsolódni az adatbázishoz.'
            });
        }

        const sql = `
            SELECT
                id,
                title,
                DATE_FORMAT(event_date, '%Y-%m-%d') AS event_date,
                TIME_FORMAT(event_time, '%H:%i') AS event_time,
                category,
                location,
                description,
                created_by,
                created_at
            FROM events
            ORDER BY event_date ASC, event_time ASC
        `;

        connection.query(sql, (error, events) => {

            connection.end();

            if (error) {
                console.error('Esemény lekérési hiba:', error);

                return res.status(500).json({
                    error: 'Nem sikerült betölteni az eseményeket.'
                });
            }

            res.json(events);

        });

    });

});


// ==========================================
// ÚJ ESEMÉNY LÉTREHOZÁSA
// ==========================================

app.post('/api/events', requireLogin, (req, res) => {

    const {
        title,
        event_date,
        event_time,
        category,
        location,
        description
    } = req.body;


    // Kötelező mezők ellenőrzése
    if (
        typeof title !== 'string' ||
        !title.trim() ||
        !event_date ||
        !event_time ||
        !category ||
        typeof location !== 'string' ||
        !location.trim()
    ) {
        return res.status(400).json({
            error: 'Minden kötelező mezőt ki kell tölteni!'
        });
    }


    // Kategóriák ellenőrzése
    const allowedCategories = [
        'Megbeszélés',
        'Rendezvény',
        'Képzés',
        'Határidő'
    ];

    if (!allowedCategories.includes(category)) {

        return res.status(400).json({
            error: 'Érvénytelen eseménykategória.'
        });

    }


    // Dátum és idő formátumának ellenőrzése
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(event_date) ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(event_time)
    ) {
        return res.status(400).json({
            error: 'Érvénytelen dátum vagy időpont.'
        });
    }


    const connection = kapcsolat();

    connection.connect((connectError) => {

        if (connectError) {

            console.error(connectError);

            return res.status(500).json({
                error: 'Adatbázis-kapcsolati hiba.'
            });

        }


        const sql = `
            INSERT INTO events (
                title,
                event_date,
                event_time,
                category,
                location,
                description,
                created_by
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;


        const values = [
            title.trim(),
            event_date,
            event_time,
            category,
            location.trim(),
            typeof description === 'string' ? description.trim() : null,
            req.session.user.id
        ];


        connection.query(sql, values, (error, result) => {

            connection.end();

            if (error) {

                console.error('Esemény mentési hiba:', error);

                return res.status(500).json({
                    error: 'Az esemény mentése nem sikerült.'
                });

            }


            res.status(201).json({

                success: true,

                message: 'Az esemény sikeresen létrejött!',

                eventId: result.insertId

            });

        });

    });

});


// ==========================================
// ESEMÉNY TÖRLÉSE
// ==========================================

app.delete('/api/events/:id', requireLogin, (req, res) => {

    const eventId = Number(req.params.id);

    if (!Number.isSafeInteger(eventId) || eventId <= 0) {

        return res.status(400).json({
            error: 'Érvénytelen eseményazonosító.'
        });

    }


    const connection = kapcsolat();

    connection.connect((connectError) => {

        if (connectError) {

            console.error(connectError);

            return res.status(500).json({
                error: 'Adatbázis-kapcsolati hiba.'
            });

        }


        connection.query(
            'DELETE FROM events WHERE id = ?',
            [eventId],
            (error, result) => {

                connection.end();

                if (error) {

                    console.error('Esemény törlési hiba:', error);

                    return res.status(500).json({
                        error: 'Az esemény törlése nem sikerült.'
                    });

                }


                if (result.affectedRows === 0) {

                    return res.status(404).json({
                        error: 'Az esemény nem található.'
                    });

                }


                res.json({
                    success: true,
                    message: 'Az esemény sikeresen törölve.'
                });

            }
        );

    });

});


// Esemény törlése
app.delete('/api/events/:id', requireLogin, async (req, res) => {
    try {
        const eventId = Number(req.params.id);

        if (!Number.isSafeInteger(eventId) || eventId <= 0) {
            return res.status(400).json({
                error: 'Érvénytelen eseményazonosító.'
            });
        }

        const [result] = await db.execute(
            'DELETE FROM events WHERE id = ?',
            [eventId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: 'Az esemény nem található.'
            });
        }

        res.json({
            success: true,
            message: 'Az esemény sikeresen törölve.'
        });

    } catch (error) {
        console.error('Esemény törlési hiba:', error);

        res.status(500).json({
            error: 'Az esemény törlése nem sikerült.'
        });
    }
});

// 4. Munkatársak (Telefonkönyv)
app.get('/api/colleagues', requireLogin, (req, res) => {
    const connection = kapcsolat();
    connection.connect();
    connection.query("SELECT id, CONCAT(last_name, ' ', first_name) AS name, email, department, role, phone FROM users ORDER BY last_name ASC", (err, rows) => {
        connection.end();
        if (err) return res.status(500).json({ error: 'Hiba a munkatársak lekérésekor.' });
        res.json(rows.map(u => ({ ...u, avatarUrl: buildAvatarUrl(u.name) })));
    });
});

// 5. Szabadságigénylés
app.get('/api/leave', requireLogin, (req, res) => {
    const connection = kapcsolat();
    connection.connect();
    connection.query('SELECT remaining_vacation_days FROM users WHERE id = ?', [req.session.user.id], (err, userRows) => {
        connection.query('SELECT * FROM leave_requests WHERE user_id = ? ORDER BY start_date DESC', [req.session.user.id], (err2, requests) => {
            connection.end();
            if (err || err2) return res.status(500).json({ error: 'Hiba a szabadság adatok lekérésekor.' });
            res.json({ remainingDays: userRows[0].remaining_vacation_days, requests });
        });
    });
});

app.post('/api/leave', requireLogin, (req, res) => {
    const { startDate, endDate, leaveType } = req.body;
    if (!startDate || !endDate) return res.status(400).json({ error: 'Kezdő és záró dátum kötelező!' });

    const daysCount = Math.max(1, Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1);
    const connection = kapcsolat();
    connection.connect();

    connection.query('SELECT remaining_vacation_days FROM users WHERE id = ?', [req.session.user.id], (err, rows) => {
        if (err || rows[0].remaining_vacation_days < daysCount) {
            connection.end();
            return res.status(400).json({ error: 'Nincs elegendő kivehető szabadságod!' });
        }

        connection.query(
            'INSERT INTO leave_requests (user_id, start_date, end_date, days_count, leave_type, status) VALUES (?, ?, ?, ?, ?, "approved")',
            [req.session.user.id, startDate, endDate, daysCount, leaveType || 'Éves rendes szabadság'],
            (err2) => {
                if (err2) {
                    connection.end();
                    return res.status(500).json({ error: 'Mentési hiba.' });
                }
                connection.query('UPDATE users SET remaining_vacation_days = remaining_vacation_days - ? WHERE id = ?', [daysCount, req.session.user.id], () => {
                    connection.end();
                    res.status(201).json({ message: 'Szabadság rögzítve!' });
                });
            }
        );
    });
});

// 6. Dokumentumtár
app.get('/api/documents', requireLogin, (req, res) => {
    const connection = kapcsolat();
    connection.connect();
    connection.query('SELECT * FROM documents ORDER BY uploaded_at DESC', (err, rows) => {
        connection.end();
        if (err) return res.status(500).json({ error: 'Hiba a dokumentumok lekérésekor.' });
        res.json(rows);
    });
});

// 7. Projektek
app.get('/api/projects', requireLogin, (req, res) => {
    const category = req.query.category || 'active';
    const connection = kapcsolat();
    connection.connect();
    connection.query('SELECT * FROM projects WHERE category = ? ORDER BY deadline ASC', [category], (err, rows) => {
        connection.end();
        if (err) return res.status(500).json({ error: 'Hiba a projektek lekérésekor.' });
        res.json(rows);
    });
});

// 8. IT Helpdesk & Feladatok
app.get('/api/helpdesk', requireLogin, (req, res) => {
    const connection = kapcsolat();
    connection.connect();
    connection.query('SELECT * FROM it_tickets WHERE user_id = ? ORDER BY created_at DESC', [req.session.user.id], (err, tickets) => {
        connection.query('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC', [req.session.user.id], (err2, tasks) => {
            connection.end();
            if (err || err2) return res.status(500).json({ error: 'Hiba a helpdesk adatok lekérésekor.' });
            res.json({ tickets, tasks });
        });
    });
});

app.patch('/api/tasks/:id/complete', requireLogin, (req, res) => {
    const connection = kapcsolat();
    connection.connect();
    connection.query('UPDATE tasks SET status = "completed" WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id], (err) => {
        connection.end();
        if (err) return res.status(500).json({ error: 'Hiba a feladat frissítésekor.' });
        res.json({ message: 'Feladat lezárva' });
    });
});

// 9. Tudásbázis & Wiki
app.get('/api/wiki', requireLogin, (req, res) => {
    const connection = kapcsolat();
    connection.connect();
    connection.query('SELECT * FROM wiki_articles ORDER BY category ASC', (err, rows) => {
        connection.end();
        if (err) return res.status(500).json({ error: 'Hiba a tudásbázis lekérésekor.' });
        res.json(rows);
    });
});

// 10. Kereső & Új igénylés
app.get('/api/search', requireLogin, (req, res) => {
    const q = `%${(req.query.q || '').trim()}%`;
    const connection = kapcsolat();
    connection.connect();

    connection.query("SELECT id, CONCAT(last_name, ' ', first_name) AS name, department, email FROM users WHERE CONCAT(last_name, ' ', first_name) LIKE ? OR department LIKE ?", [q, q], (err, colleagues) => {
        connection.query('SELECT id, title, category, url FROM documents WHERE title LIKE ? OR category LIKE ?', [q, q], (err2, documents) => {
            connection.end();
            res.json({ colleagues: colleagues || [], documents: documents || [] });
        });
    });
});

app.post('/api/requests', requireLogin, (req, res) => {
    const { type, subject, description } = req.body;
    if (!type || !subject) return res.status(400).json({ error: 'Kötelező mezők hiányoznak!' });

    const connection = kapcsolat();
    connection.connect();

    if (type === 'it_ticket') {
        connection.query('INSERT INTO it_tickets (user_id, subject, description, status) VALUES (?, ?, ?, "in_progress")', [req.session.user.id, subject, description || null], (err) => {
            connection.end();
            if (err) return res.status(500).json({ error: 'Mentési hiba' });
            res.status(201).json({ message: 'IT hibajegy rögzítve' });
        });
    } else if (type === 'task') {
        connection.query('INSERT INTO tasks (user_id, title, status) VALUES (?, ?, "open")', [req.session.user.id, subject], (err) => {
            connection.end();
            if (err) return res.status(500).json({ error: 'Mentési hiba' });
            res.status(201).json({ message: 'Feladat létrehozva' });
        });
    } else {
        connection.end();
        res.status(400).json({ error: 'Ismeretlen típus' });
    }
});

// Admin példa végpont (csak HR Vezető / Admin)
app.get('/api/admin/users', requireLogin, requireAdmin, (req, res) => {
    const connection = kapcsolat();
    connection.connect();
    connection.query('SELECT id, first_name, last_name, email, department, role FROM users', (err, result) => {
        connection.end();
        if (err) return res.status(500).json({ error: 'Hiba a lekérés során.' });
        res.json(result);
    });
});

// 404 kezelés
app.use((req, res) => {
    res.status(404).json({ error: 'A keresett végpont vagy oldal nem található.' });
});

app.listen(PORT, () => {
    console.log(`🚀 XakmaIntra session-alapú szerver fut: http://localhost:${PORT}`);
});
