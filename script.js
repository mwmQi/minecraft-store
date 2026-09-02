// ===== SIDEBAR NAVIGATION =====
const navItems = document.querySelectorAll('.nav-item[data-section]');
const sections = document.querySelectorAll('.content-section');

function activateSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (!section) return false;

    const isNew = !section.classList.contains('active');
    navItems.forEach(item => {
        item.classList.toggle('active', item.dataset.section === sectionId);
    });
    sections.forEach(s => {
        s.classList.toggle('active', s.id === sectionId);
    });

    if (isNew) window.scrollTo({ top: 0, behavior: 'auto' });
    return true;
}

navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        const sectionId = item.dataset.section;
        if (!sectionId) return;
        if (location.hash !== `#${sectionId}`) {
            location.hash = sectionId;
        } else {
            activateSection(sectionId);
        }
    });
});

window.addEventListener('hashchange', () => {
    const sectionId = location.hash.slice(1);
    if (sectionId) activateSection(sectionId);
});

const initialHash = location.hash.slice(1);
if (initialHash) activateSection(initialHash);

// ===== COPY IP =====
const copyIP = document.getElementById('copyIP');
if (copyIP) {
    copyIP.addEventListener('click', () => {
        copyText('play.soulcity.fun').then(() => {
            showToast('IP copied to clipboard!');
        }).catch(() => {
            showToast('Could not copy automatically — IP: play.soulcity.fun');
        });
    });
    copyIP.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            copyIP.click();
        }
    });
}

function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text);
    }
    // Fallback for non-secure contexts (http://) where the Clipboard API is unavailable
    return new Promise((resolve, reject) => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
        } catch (err) {
            reject(err);
        } finally {
            document.body.removeChild(textarea);
        }
    });
}

// ===== TOAST =====
let toastTimer;
function showToast(msg) {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toastMsg');
    toastMsg.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

// ===== CART =====
const CART_KEY = 'soulcity-cart';

let cart = loadCart();
updateCart();

function loadCart() {
    try {
        const stored = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
        if (!Array.isArray(stored)) return [];
        return stored
            .filter(item => item && typeof item.name === 'string' && Number.isFinite(item.price))
            .map(item => ({ ...item, qty: Math.max(1, item.qty || 1) }));
    } catch (err) {
        return [];
    }
}

function saveCart() {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (err) {
        // Storage unavailable (private mode etc.); cart still works for this session.
    }
}

function addToCart(name, price) {
    const existing = cart.find(item => item.name === name);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ name, price: parseFloat(price), qty: 1 });
    }
    updateCart();
    showToast(`${name} added to cart!`);
}

function changeQuantity(name, delta) {
    const item = cart.find(i => i.name === name);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) removeFromCart(name);
    updateCart();
}

function removeFromCart(name) {
    cart = cart.filter(item => item.name !== name);
    updateCart();
}

function updateCart() {
    const cartItems = document.getElementById('cartItems');
    const cartCount = document.getElementById('cartCount');
    const cartTotal = document.getElementById('cartTotal');

    const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);
    cartCount.textContent = itemCount;

    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="cart-empty">Your cart is empty</p>';
    } else {
        cartItems.innerHTML = cart.map(item => `
            <div class="cart-item" data-name="${item.name}">
                <div class="cart-item-info">
                    <p class="cart-item-name">${item.name}</p>
                    <p class="cart-item-price">$${(item.price * item.qty).toFixed(2)}${item.qty > 1 ? ` <span class="cart-qty-note">(${item.qty} × $${item.price.toFixed(2)})</span>` : ''}</p>
                </div>
                <div class="cart-item-actions">
                    <button class="cart-qty-btn" data-action="minus" data-name="${item.name}" aria-label="Decrease quantity of ${item.name}"${item.qty <= 1 ? ' disabled' : ''}><i class="mdi mdi-minus"></i></button>
                    <button class="cart-qty-btn" data-action="plus" data-name="${item.name}" aria-label="Increase quantity of ${item.name}"><i class="mdi mdi-plus"></i></button>
                    <button class="cart-item-remove" data-action="remove" data-name="${item.name}" aria-label="Remove ${item.name} from cart"><i class="mdi mdi-delete"></i></button>
                </div>
            </div>
        `).join('');
    }

    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    cartTotal.textContent = `$${total.toFixed(2)}`;

    saveCart();
}

document.getElementById('cartItems').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, name } = btn.dataset;
    if (action === 'plus') changeQuantity(name, 1);
    else if (action === 'minus') changeQuantity(name, -1);
    else if (action === 'remove') removeFromCart(name);
});

// Add to cart buttons
document.querySelectorAll('.btn-add-cart').forEach(btn => {
    btn.addEventListener('click', () => {
        addToCart(btn.dataset.product, btn.dataset.price);
    });
});

// ===== CART SIDEBAR =====
const cartFloat = document.getElementById('cartFloat');
const cartSidebar = document.getElementById('cartSidebar');
const cartOverlay = document.getElementById('cartOverlay');
const cartClose = document.getElementById('cartClose');

function setBodyScrollLock(locked) {
    document.body.classList.toggle('no-scroll', locked);
}

function openCart() {
    cartSidebar.classList.add('show');
    cartOverlay.classList.add('show');
    setBodyScrollLock(true);
}

function closeCart() {
    cartSidebar.classList.remove('show');
    cartOverlay.classList.remove('show');
    setBodyScrollLock(false);
}

cartFloat.addEventListener('click', openCart);
cartClose.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

// ===== LOGIN MODAL =====
const loginBtn = document.getElementById('loginBtn');
const loginModal = document.getElementById('loginModal');
const modalClose = document.getElementById('modalClose');
const submitLogin = document.getElementById('submitLogin');
const usernameInput = document.getElementById('usernameInput');
const loginError = document.getElementById('loginError');
const tabJava = document.getElementById('tabJava');
const tabBedrock = document.getElementById('tabBedrock');

let platform = 'Java';

function openLogin() {
    loginModal.classList.add('show');
    usernameInput.focus();
    setBodyScrollLock(true);
}

function closeLogin() {
    loginModal.classList.remove('show');
    loginError.style.display = 'none';
    setBodyScrollLock(false);
}

loginBtn.addEventListener('click', openLogin);
loginBtn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLogin();
    }
});
modalClose.addEventListener('click', closeLogin);
loginModal.addEventListener('click', (e) => {
    if (e.target === loginModal) closeLogin();
});
usernameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitLogin.click();
});
usernameInput.addEventListener('input', () => {
    if (loginError.style.display === 'block') loginError.style.display = 'none';
});

tabJava.addEventListener('click', () => {
    platform = 'Java';
    tabJava.classList.add('active');
    tabBedrock.classList.remove('active');
    usernameInput.placeholder = 'Enter your Java username';
});

tabBedrock.addEventListener('click', () => {
    platform = 'Bedrock';
    tabBedrock.classList.add('active');
    tabJava.classList.remove('active');
    usernameInput.placeholder = 'Enter your Bedrock gamertag';
});

submitLogin.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (!username) {
        loginError.textContent = 'Please enter a username';
        loginError.style.display = 'block';
        return;
    }
    if (username.length < 3 || username.length > 16) {
        loginError.textContent = 'Username must be 3-16 characters';
        loginError.style.display = 'block';
        return;
    }
    if (/\s/.test(username)) {
        loginError.textContent = 'No spaces allowed';
        loginError.style.display = 'block';
        return;
    }

    // Update profile
    document.querySelector('.profile-title').textContent = username;
    document.querySelector('.profile-desc').textContent = platform;

    closeLogin();
    usernameInput.value = '';

    showToast(`Logged in as ${username} (${platform})`);
});

// ===== GIFTCARD =====
const giftcardInput = document.getElementById('giftcardInput');
const giftcardCheck = document.getElementById('giftcardCheck');
if (giftcardInput && giftcardCheck) {
    const checkGiftcard = () => {
        if (!giftcardInput.value.trim()) {
            showToast('Enter a gift card code first');
            return;
        }
        showToast('Invalid gift card code');
    };
    giftcardCheck.addEventListener('click', checkGiftcard);
    giftcardInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') checkGiftcard();
    });
}

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (loginModal.classList.contains('show')) closeLogin();
    else if (cartSidebar.classList.contains('show')) closeCart();
});

// ===== CHECKOUT =====
document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (cart.length === 0) {
        showToast('Your cart is empty!');
        return;
    }
    const username = document.querySelector('.profile-title').textContent;
    if (username === 'Guest') {
        showToast('Please login first!');
        closeCart();
        openLogin();
        return;
    }
    showToast('Redirecting to checkout...');
    // In production, redirect to payment gateway
});
