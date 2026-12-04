// ===== HELPERS =====
const $ = (id) => document.getElementById(id);
const money = (n) => `$${n.toFixed(2)}`;

function showToast(msg, type = 'ok') {
    const toast = $('toast');
    const icon = $('toastIcon');
    $('toastMsg').textContent = msg;
    toast.classList.toggle('warn', type === 'warn');
    icon.className = type === 'warn' ? 'mdi mdi-alert-circle' : 'mdi mdi-check-circle';
    toast.classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function lockBody(locked) {
    document.body.classList.toggle('locked', locked);
}

// ===== SECTION ROUTING (hash based, deep-linkable) =====
const navItems = document.querySelectorAll('.nav-item[data-section]');
const sections = document.querySelectorAll('.section');
const SECTION_IDS = [...sections].map((s) => s.id);

function showSection(id, { scroll = true } = {}) {
    if (!SECTION_IDS.includes(id)) id = 'home';
    navItems.forEach((n) => n.classList.toggle('active', n.dataset.section === id));
    sections.forEach((s) => s.classList.toggle('active', s.id === id));
    if (scroll && id !== 'home') {
        const top = document.querySelector('.layout').getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top, behavior: 'smooth' });
    }
}

function routeFromHash(opts) {
    showSection(location.hash.replace('#', '') || 'home', opts);
}

window.addEventListener('hashchange', () => routeFromHash());
routeFromHash({ scroll: false });

// ===== COPY IP =====
$('copyIP').addEventListener('click', async () => {
    const ip = 'play.soulcity.fun';
    try {
        if (!navigator.clipboard) throw new Error('unavailable');
        await navigator.clipboard.writeText(ip);
        showToast('Server IP copied to clipboard');
    } catch {
        showToast(`Copy failed — the IP is ${ip}`, 'warn');
    }
});

// ===== CART =====
const CART_KEY = 'soulcity-cart';
let cart = [];
try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch { cart = []; }

function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* storage unavailable */ }
}

function cartQty() {
    return cart.reduce((n, i) => n + i.qty, 0);
}

function addToCart(name, price) {
    const existing = cart.find((i) => i.name === name);
    if (existing) existing.qty += 1;
    else cart.push({ name, price: parseFloat(price), qty: 1 });
    renderCart(true);
    showToast(`${name} added to cart`);
}

function changeQty(index, delta) {
    const item = cart[index];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart.splice(index, 1);
    renderCart();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    renderCart();
}

function renderCart(bump = false) {
    saveCart();
    const count = cartQty();
    [$('cartCount'), $('cartCountFloat')].forEach((el) => {
        el.textContent = count;
        el.classList.toggle('show', count > 0);
        if (bump) {
            el.classList.remove('bump');
            void el.offsetWidth;
            el.classList.add('bump');
        }
    });

    const list = $('cartItems');
    if (cart.length === 0) {
        list.innerHTML = `
            <div class="cart-empty">
                <i class="mdi mdi-cart-off"></i>
                <strong>Your cart is empty</strong>
                <p>Browse ranks, keys and items to get started.</p>
            </div>`;
    } else {
        list.innerHTML = cart.map((item, i) => `
            <div class="cart-item">
                <div>
                    <p class="cart-item-name">${item.name}</p>
                    <p class="cart-item-unit">${money(item.price)} each</p>
                </div>
                <p class="cart-item-price">${money(item.price * item.qty)}</p>
                <div class="cart-item-controls">
                    <button class="qty-btn" data-action="dec" data-index="${i}" aria-label="Decrease quantity" ${item.qty === 1 ? 'disabled' : ''}><i class="mdi mdi-minus"></i></button>
                    <span class="qty-val">${item.qty}</span>
                    <button class="qty-btn" data-action="inc" data-index="${i}" aria-label="Increase quantity"><i class="mdi mdi-plus"></i></button>
                    <button class="cart-item-remove" data-action="remove" data-index="${i}"><i class="mdi mdi-trash-can-outline"></i> Remove</button>
                </div>
            </div>`).join('');
    }

    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    $('cartTotal').textContent = money(total);
}

$('cartItems').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const i = Number(btn.dataset.index);
    if (btn.dataset.action === 'inc') changeQty(i, 1);
    else if (btn.dataset.action === 'dec') changeQty(i, -1);
    else removeFromCart(i);
});

document.querySelectorAll('.btn-add').forEach((btn) => {
    btn.addEventListener('click', () => {
        addToCart(btn.dataset.product, btn.dataset.price);
        const original = btn.innerHTML;
        btn.classList.add('added');
        btn.innerHTML = '<i class="mdi mdi-check"></i> Added';
        setTimeout(() => { btn.classList.remove('added'); btn.innerHTML = original; }, 1200);
    });
});

// Cart drawer
const cartSidebar = $('cartSidebar');
const cartOverlay = $('cartOverlay');

function openCart() {
    cartSidebar.classList.add('show');
    cartOverlay.classList.add('show');
    cartSidebar.setAttribute('aria-hidden', 'false');
    lockBody(true);
}
function closeCart() {
    cartSidebar.classList.remove('show');
    cartOverlay.classList.remove('show');
    cartSidebar.setAttribute('aria-hidden', 'true');
    lockBody(false);
}

$('cartFloat').addEventListener('click', openCart);
$('cartTop').addEventListener('click', openCart);
$('cartClose').addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

renderCart();

// ===== LOGIN =====
const loginModal = $('loginModal');
const loginForm = $('loginForm');
const usernameInput = $('usernameInput');
const loginError = $('loginError');
const loginPreview = $('loginPreview');
const loginPreviewName = $('loginPreviewName');
const tabJava = $('tabJava');
const tabBedrock = $('tabBedrock');

const USER_KEY = 'soulcity-user';
let platform = 'Java';
let user = null;
try { user = JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { user = null; }

function avatarUrl(name, size) {
    return `https://crafthead.net/avatar/${encodeURIComponent(name || 'Steve')}/${size}`;
}

function applyUser() {
    const title = document.querySelector('.profile-title');
    const desc = document.querySelector('.profile-desc');
    if (user) {
        title.textContent = user.name;
        desc.textContent = `${user.platform} · click to switch`;
        $('profileAvatar').src = avatarUrl(user.name, 40);
    } else {
        title.textContent = 'Guest';
        desc.textContent = 'Click to login';
        $('profileAvatar').src = avatarUrl('Steve', 40);
    }
}

function openLogin() {
    loginModal.classList.add('show');
    loginModal.setAttribute('aria-hidden', 'false');
    lockBody(true);
    setTimeout(() => usernameInput.focus(), 50);
}
function closeLogin() {
    loginModal.classList.remove('show');
    loginModal.setAttribute('aria-hidden', 'true');
    lockBody(false);
    loginError.textContent = '';
}

$('loginBtn').addEventListener('click', openLogin);
$('modalClose').addEventListener('click', closeLogin);
loginModal.addEventListener('click', (e) => { if (e.target === loginModal) closeLogin(); });

function setPlatform(p) {
    platform = p;
    tabJava.classList.toggle('active', p === 'Java');
    tabBedrock.classList.toggle('active', p === 'Bedrock');
    tabJava.setAttribute('aria-selected', p === 'Java');
    tabBedrock.setAttribute('aria-selected', p === 'Bedrock');
    usernameInput.placeholder = p === 'Java' ? 'Enter your Java username' : 'Enter your Bedrock gamertag';
}
tabJava.addEventListener('click', () => setPlatform('Java'));
tabBedrock.addEventListener('click', () => setPlatform('Bedrock'));

let previewTimer;
usernameInput.addEventListener('input', () => {
    loginError.textContent = '';
    const v = usernameInput.value.trim();
    loginPreviewName.textContent = v || 'Your username';
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => { loginPreview.src = avatarUrl(v, 64); }, 400);
});

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = usernameInput.value.trim();
    let err = '';
    if (!name) err = 'Please enter a username';
    else if (name.length < 3 || name.length > 16) err = 'Username must be 3–16 characters';
    else if (/\s/.test(name)) err = 'No spaces allowed';
    if (err) { loginError.textContent = err; usernameInput.focus(); return; }

    user = { name, platform };
    try { localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch { /* ignore */ }
    applyUser();
    closeLogin();
    usernameInput.value = '';
    loginPreviewName.textContent = 'Your username';
    showToast(`Logged in as ${name} (${platform})`);
});

applyUser();

// ===== CHECKOUT =====
$('checkoutBtn').addEventListener('click', () => {
    if (cart.length === 0) { showToast('Your cart is empty', 'warn'); return; }
    if (!user) {
        showToast('Login first so we know who to deliver to', 'warn');
        closeCart();
        openLogin();
        return;
    }
    showToast('Redirecting to secure checkout…');
    // In production, redirect to the payment gateway here.
});

// ===== GIFT CARD =====
$('giftcardForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const msg = $('giftcardMsg');
    const code = $('giftcardInput').value.trim().toUpperCase();
    msg.classList.remove('error');
    if (!code) { msg.textContent = 'Enter a gift card code.'; msg.classList.add('error'); return; }
    if (!/^[A-Z0-9]{4}(-?[A-Z0-9]{4}){2}$/.test(code)) {
        msg.textContent = 'That code doesn\'t look right. Format: XXXX-XXXX-XXXX';
        msg.classList.add('error');
        return;
    }
    msg.textContent = 'Code accepted — balance will apply at checkout.';
});

// ===== KEYBOARD =====
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (loginModal.classList.contains('show')) closeLogin();
    else if (cartSidebar.classList.contains('show')) closeCart();
});

$('year').textContent = new Date().getFullYear();
