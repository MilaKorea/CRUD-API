// ===== API =====
const API = {
    list:   '/api/users',
    one:    id => '/api/users/' + id,
    create: '/api/users',
    update: id => '/api/users/' + id,
    remove: id => '/api/users/' + id,
    mePaths: ['/api/users/me','/api/user/me','/users/me']
};

// ===== CSRF =====
function csrfHeader() {
    const token = document.querySelector('meta[name="_csrf"]')?.content;
    const headerName = document.querySelector('meta[name="_csrf_header"]')?.content || 'X-CSRF-TOKEN';
    return token ? { [headerName]: token } : {};
}

// ===== Utils =====
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => (
    {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]
));
const rolesAsText = u => (u.roles||[]).map(r => (r.roleName || r.name || r).replace('ROLE_','')).join(', ');
function rolesPayload(checkedCodes) {
    return checkedCodes.map(code => ({ roleName: code }));
}

// ===== Validation =====
function validateUser(user) {
    const nameRe = /^[A-Za-zА-Яа-яЁё\u0400-\u04FF\uAC00-\uD7A3\s-]+$/u;
    const usernameRe = /^[A-Za-z0-9]+$/;
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!user.name || !nameRe.test(user.name)) {
        alert("First Name must contain only letters.");
        return false;
    }
    if (!user.lastName || !nameRe.test(user.lastName)) {
        alert("Last Name must contain only letters.");
        return false;
    }
    if (!user.username || !usernameRe.test(user.username)) {
        alert("Username must contain only letters and digits, no spaces.");
        return false;
    }
    if (!user.email || !emailRe.test(user.email)) {
        alert("Please enter a valid email.");
        return false;
    }
    if (!user.age || user.age <= 0) {
        alert("Age must be greater than 0.");
        return false;
    }
    return true;
}

// ===== Input restrictions (real-time) =====
function initInputRestrictions() {
    // First Name, Last Name
    document.querySelectorAll('input[name="name"], input[name="lastName"]').forEach(inp => {
        inp.addEventListener('input', () => {
            inp.value = inp.value.replace(/[^A-Za-zА-Яа-яЁё\u0400-\u04FF\uAC00-\uD7A3\s-]/gu, '');
        });
    });

    // Username
    document.querySelectorAll('input[name="username"]').forEach(inp => {
        inp.addEventListener('input', () => {
            inp.value = inp.value.replace(/[^A-Za-z0-9]/g, '');
        });
    });

    // Email
    document.querySelectorAll('input[name="email"]').forEach(inp => {
        inp.addEventListener('input', () => {
            inp.value = inp.value.replace(/[^A-Za-z0-9@._-]/g, '');
        });
    });

    // Age
    document.querySelectorAll('input[name="age"]').forEach(inp => {
        inp.addEventListener('input', () => {
            inp.value = inp.value.replace(/[^0-9]/g, '');
            if (inp.value && Number(inp.value) <= 0) inp.value = '';
        });
    });
}

// ===== Render row in Admin table =====
function renderRow(u){
    const tr = document.createElement('tr');
    tr.innerHTML = `
    <td>${u.id ?? ''}</td>
    <td>${esc(u.name ?? '')}</td>
    <td>${esc(u.lastName ?? '')}</td>
    <td>${u.age ?? ''}</td>
    <td>${esc(u.email ?? '')}</td>
    <td>${esc(u.username ?? '')}</td>
    <td>${esc(rolesAsText(u))}</td>
    <td><button class="btn btn-sm btn-outline-primary" data-edit="${u.id}">Edit</button></td>
    <td><button class="btn btn-sm btn-outline-danger" data-del="${u.id}">Delete</button></td>`;
    return tr;
}

// ===== Load Users (Admin) =====
async function loadUsers(){
    const tbody = document.getElementById('users-body');
    if(!tbody) return false;
    tbody.innerHTML = '<tr><td colspan="9">Loading...</td></tr>';
    try{
        const r = await fetch(API.list, {credentials:'same-origin'});
        if(!r.ok) throw new Error('HTTP '+r.status);
        const users = await r.json();
        tbody.innerHTML = '';
        users.forEach(u => tbody.appendChild(renderRow(u)));
        return true;
    }catch(e){
        console.error(e);
        tbody.innerHTML = '<tr><td colspan="9" class="text-danger">Load error</td></tr>';
        return false;
    }
}

// ===== Form -> User object =====
function formToUser(form){
    const data = Object.fromEntries(new FormData(form).entries());
    const checked = Array.from(form.querySelectorAll('input[name="roles"]:checked')).map(i => i.value);
    return {
        id: data.id ? Number(data.id) : undefined,
        name: data.name?.trim(),
        lastName: data.lastName?.trim(),
        age: data.age ? Number(data.age) : undefined,
        email: data.email?.trim(),
        username: data.username?.trim(),
        password: data.password || undefined,
        roles: rolesPayload(checked)
    };
}

// ===== Admin panel =====
function initAdminPage(){
    const tbody = document.getElementById('users-body');
    if(!tbody) return;

    loadUsers();

    // Create
    document.getElementById('form-new')?.addEventListener('submit', async (e)=>{
        e.preventDefault();
        const user = formToUser(e.target);
        if (!validateUser(user)) return;
        try{
            const r = await fetch(API.create, {
                method:'POST',
                headers:{ 'Content-Type':'application/json', ...csrfHeader() },
                credentials:'same-origin',
                body: JSON.stringify(user)
            });
            if(!r.ok){
                let errorMsg = '';
                try{
                    const err = await r.json();
                    errorMsg = err.message || JSON.stringify(err);
                }catch{
                    errorMsg = await r.text();
                }
                alert('Create error\n' + errorMsg);
               return;
            }
            document.querySelector('#modalNew .btn-close')?.click();
            e.target.reset();
            await loadUsers();
        }catch(err){ alert('Create error'); console.error(err); }
    });

    // Open Edit
    tbody.addEventListener('click', async (e)=>{
        const id = e.target?.getAttribute('data-edit');
        if(!id) return;
        let u = null;
        try{
            const r = await fetch(API.one(id), {credentials:'same-origin'});
            if(r.ok) u = await r.json();
        }catch(_){}
        if(!u){
            const tr = e.target.closest('tr');
            u = {
                id,
                name: tr.children[2].textContent,
                lastName: tr.children[3].textContent,
                age: tr.children[4].textContent,
                email: tr.children[5].textContent,
                username: tr.children[1].textContent,
            };
        }
        const f = document.getElementById('form-edit');
        f.id.value        = u.id ?? '';
        f.name.value      = u.name ?? '';
        f.lastName.value  = u.lastName ?? '';
        f.age.value       = u.age ?? '';
        f.email.value     = u.email ?? '';
        f.username.value  = u.username ?? '';
        f.password.value  = '';
        const set = new Set((u.roles||[]).map(r => r.roleName || r.name));
        f.querySelectorAll('input[name="roles"]').forEach(ch => ch.checked = set.has(ch.value));
        new bootstrap.Modal(document.getElementById('modalEdit')).show();
        initInputRestrictions();
    });

    // Save Edit
    document.getElementById('form-edit')?.addEventListener('submit', async (e)=>{
        e.preventDefault();
        const user = formToUser(e.target);
        if (!validateUser(user)) return;
        try{
            const r = await fetch(API.update(user.id), {
                method:'PUT',
                headers:{ 'Content-Type':'application/json', ...csrfHeader() },
                credentials:'same-origin',
                body: JSON.stringify(user)
            });
            if(!r.ok){
                let errorMsg = '';
                try{
                    const err = await r.json();
                    errorMsg = err.message || JSON.stringify(err);
                }catch{
                    errorMsg = await r.text();
                }
                alert('Create error\n' + errorMsg);
                return;
            }
            document.querySelector('#modalEdit .btn-close')?.click();
            await loadUsers();
        }catch(err){ alert('Save error'); console.error(err); }
    });

    // Delete
    tbody.addEventListener('click', async (e)=>{
        const id = e.target?.getAttribute('data-del');
        if(!id) return;
        if(!confirm('Delete user #'+id+'?')) return;
        try{
            const r = await fetch(API.remove(id), {
                method:'DELETE',
                headers:{ ...csrfHeader() },
                credentials:'same-origin'
            });
            if(!r.ok){
                const t = await r.text().catch(()=> '');
                alert('Delete error\n' + (t || ('HTTP '+r.status)));
                return;
            }
            await loadUsers();
        }catch(err){ alert('Delete error'); console.error(err); }
    });
}

// ===== User page =====
async function fillUserPage(){
    const idCell = document.getElementById('u-id');
    if(!idCell) return;
    for (const p of API.mePaths){
        try{
            const r = await fetch(p, {credentials:'same-origin'});
            if(!r.ok) continue;
            const u = await r.json();
            document.getElementById('u-id').textContent       = u.id ?? '';
            document.getElementById('u-name').textContent     = esc(u.name ?? '');
            document.getElementById('u-last').textContent     = esc(u.lastName ?? '');
            document.getElementById('u-age').textContent      = u.age ?? '';
            document.getElementById('u-email').textContent    = esc(u.email ?? '');
            document.getElementById('u-username').textContent = esc(u.username ?? '');
            document.getElementById('u-roles').textContent    = rolesAsText(u);
            break;
        }catch(_){}
    }
}

// ===== Start =====
document.addEventListener('DOMContentLoaded', ()=>{
    initAdminPage();
    initInputRestrictions();
    fillUserPage();
});

