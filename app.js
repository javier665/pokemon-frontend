const API = 'https://pokemongo-backend.onrender.com';
let token = localStorage.getItem('pokemonToken'), items = [];
const el = id => document.getElementById(id);

function page(p) {
    ['home', 'pokemons', 'login'].forEach(x => el(x).classList.add('hide'));
    el(p).classList.remove('hide');
    el('title').textContent = p === 'home' ? 'Inicio' : p === 'pokemons' ? 'Pokémon' : 'Acceso';
}

function headers() {
    return {
        'Content-Type': 'application/json',
        ...(token ? {Authorization: 'Bearer ' + token} : {})
    };
}

function start() {
    el('badge').textContent = token ? 'Administrador' : 'Visitante';
    el('logout').classList.toggle('hide', !token);
    el('new').classList.toggle('hide', !token);
    el('new').style.display = token ? '' : 'none';
    page(token ? 'home' : 'login');
    draw();
    load();
}

el('loginBtn').onclick = async () => {
    try {
        let r = await fetch(API + '/auth/login', {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({
                username: el('user').value,
                password: el('pass').value
            })
        });

        if (!r.ok) throw Error('Usuario o contraseña incorrectos');

        let d = await r.json();
        token = d.token;
        localStorage.setItem('pokemonToken', token);
        el('loginError').textContent = '';
        start();
    } catch (e) {
        el('loginError').textContent = e.message;
    }
};

el('logout').onclick = () => {
    token = null;
    localStorage.removeItem('pokemonToken');
    start();
};

document.querySelectorAll('[data-page]').forEach(b => {
    b.onclick = () => page(b.dataset.page);
});

async function load() {
    try {
        let r = await fetch(API + '/v2/pokemons');
        if (!r.ok) throw Error('API HTTP ' + r.status);
        items = await r.json();
        el('total').textContent = items.length;
        draw();
    } catch (e) {
        el('cards').textContent = 'No se conecta el backend. ' + e.message;
    }
}

function emoji(t = '') {
    t = (t || '').toLowerCase();
    return t.includes('agua') ? '💧' :
        t.includes('fuego') ? '🔥' :
            t.includes('planta') ? '🌿' :
                t.includes('eléctr') ? '⚡' : '🎮';
}

function safe(s = '') {
    return String(s).replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}

function draw() {
    let q = el('search').value.toLowerCase();

    el('cards').innerHTML = items
        .filter(x => (x.nombre + (x.tipo || '')).toLowerCase().includes(q))
        .map(x => `
            <article class="poke">
                <div class="emoji">${emoji(x.tipo)}</div>
                <span class="tag">${safe(x.tipo || 'Sin tipo')}</span>
                <h3>${safe(x.nombre)}</h3>

                <div class="statgrid">
                    <span>HP ${x.hp ?? '—'}</span>
                    <span>Ataque ${x.ataque ?? '—'}</span>
                    <span>Defensa ${x.defensa ?? '—'}</span>
                    <span>Velocidad ${x.velocidad ?? '—'}</span>
                </div>

                ${token ? `
                    <div class="btns">
                        <button onclick="editP(${x.id})"
                            style="background:#e9edfa;color:#445">
                            Editar
                        </button>
                        <button onclick="deleteP(${x.id})">
                            Borrar
                        </button>
                    </div>
                ` : ''}
            </article>
        `).join('');
}

el('search').oninput = draw;

function reset() {
    if (!token) return;

    el('id').value = '';
    ['name', 'type', 'hp', 'atk', 'def', 'speed'].forEach(i => el(i).value = '');
    el('modalTitle').textContent = 'Nuevo Pokémon';
    el('formError').textContent = '';
    el('modal').showModal();
}

el('new').onclick = reset;
el('cancel').onclick = () => el('modal').close();

window.editP = id => {
    if (!token) return;

    let p = items.find(x => x.id === id);
    if (!p) return;

    el('id').value = id;
    el('name').value = p.nombre;
    el('type').value = p.tipo || '';
    el('hp').value = p.hp ?? '';
    el('atk').value = p.ataque ?? '';
    el('def').value = p.defensa ?? '';
    el('speed').value = p.velocidad ?? '';
    el('modalTitle').textContent = 'Editar Pokémon';
    el('formError').textContent = '';
    el('modal').showModal();
};

window.deleteP = async id => {
    if (!token) return;
    if (!confirm('¿Eliminar este Pokémon?')) return;

    try {
        let r = await fetch(API + '/v2/pokemons/' + id, {
            method: 'DELETE',
            headers: headers()
        });

        if (!r.ok) throw Error('No autorizado o error de servidor');
        await load();
    } catch (e) {
        alert(e.message);
    }
};

el('form').onsubmit = async e => {
    e.preventDefault();
    if (!token) return;

    let id = el('id').value;

    let payload = {
        nombre: el('name').value.trim(),
        tipo: el('type').value || null,
        hp: val('hp'),
        ataque: val('atk'),
        defensa: val('def'),
        velocidad: val('speed')
    };

    try {
        let r = await fetch(
            API + (id ? '/v2/pokemons/' + id : '/v1/pokemons'),
            {
                method: id ? 'PUT' : 'POST',
                headers: headers(),
                body: JSON.stringify(payload)
            }
        );

        if (!r.ok) throw Error('No se guardó. Revisa permisos y datos.');

        el('modal').close();
        await load();
    } catch (err) {
        el('formError').textContent = err.message;
    }
};

function val(i) {
    return el(i).value === '' ? null : Number(el(i).value);
}

start();
