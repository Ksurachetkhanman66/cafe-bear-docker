const API = `${location.protocol}//${location.hostname}:5000`;
const tokenKey = 'cafe_token';
const userKey  = 'cafe_user';

function setMsg(id, text, color='#b04') {
  const el = document.getElementById(id);
  if (el) { el.textContent = text; el.style.color = color; }
}

function saveAuth(token, user) {
  localStorage.setItem(tokenKey, token);
  localStorage.setItem(userKey, JSON.stringify(user));
}
function getToken() { return localStorage.getItem(tokenKey); }
function getUser() { try { return JSON.parse(localStorage.getItem(userKey)); } catch { return null; } }
function logout() { localStorage.removeItem(tokenKey); localStorage.removeItem(userKey); location.href = './index.html'; }

async function api(path, opts={}) {
  const headers = {...(opts.headers||{}), 'Content-Type': 'application/json'};
  const token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(`${API}${path}`, { ...opts, headers });
  if (!res.ok) throw await res.json().catch(()=>({error:'error'}));
  return res.json();
}

/* ---- Login page ---- */
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg('msg', 'กำลังเข้าสู่ระบบ...', '#555');
    const data = Object.fromEntries(new FormData(loginForm).entries());
    try {
      const { token, user } = await api('/auth/login', { method:'POST', body: JSON.stringify(data) });
      saveAuth(token, user);
      location.href = './menu.html';
    } catch (err) {
      setMsg('msg', err.error || 'เข้าสู่ระบบไม่สำเร็จ');
    }
  });
}

/* ---- Menu page ---- */
const grid = document.getElementById('grid');
const userBadge = document.getElementById('user-badge');
const cartList = document.getElementById('cart-list');
const cartTotal = document.getElementById('cart-total');
const orderMsg = document.getElementById('order-msg');
const btnOrder = document.getElementById('btn-order');
const btnLogout = document.getElementById('btn-logout');

const cart = new Map(); // key: product_id, value: {product, qty}

function renderUser() {
  const user = getUser();
  if (userBadge && user) userBadge.textContent = `👤 ${user.display_name}`;
}

function addToCart(p) {
  if (!cart.has(p.id)) cart.set(p.id, { product: p, qty: 0 });
  cart.get(p.id).qty += 1;
  renderCart();
}
function removeOne(id) {
  if (!cart.has(id)) return;
  const obj = cart.get(id);
  obj.qty -= 1;
  if (obj.qty <= 0) cart.delete(id);
  renderCart();
}
function renderCart() {
  const items = [...cart.values()];
  cartList.innerHTML = items.map(({product, qty}) => `
    <div class="cart-item">
      <div>${product.name} × ${qty}</div>
      <div>฿${(product.price * qty).toFixed(2)}</div>
    </div>
  `).join('') || '<div class="meta">ยังไม่มีสินค้า</div>';
  const total = items.reduce((s, it)=> s + it.product.price * it.qty, 0);
  cartTotal.textContent = '฿' + total.toFixed(2);
}

function card(p) {
  return `
  <div class="card">
    <img class="thumb" src="${p.image_url || ''}" alt="${p.name}">
    <div class="card-body">
      <div class="row" style="justify-content:space-between;">
        <div class="title">${p.name}</div>
        <span class="badge">${p.category}</span>
      </div>
      <div class="price">฿${Number(p.price).toFixed(2)}</div>
      <div class="row" style="margin-top:8px;">
        <button class="btn" data-add="${p.id}">เพิ่มลงตะกร้า</button>
        <button class="btn" style="background:#555" data-del="${p.id}">- 1</button>
      </div>
    </div>
  </div>
  `;
}

async function loadMenu() {
  try {
    const products = await api('/products');
    grid.innerHTML = products.map(card).join('');
  } catch (e) {
    grid.innerHTML = '<div class="meta">โหลดเมนูไม่สำเร็จ</div>';
  }
}

if (grid) {
  // ต้องมี token ถึงเข้าเมนูได้
  if (!getToken()) location.href = './index.html';
  renderUser();
  loadMenu();
  renderCart();

  document.body.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    const del = e.target.closest('[data-del]');
    if (add) {
      const id = Number(add.getAttribute('data-add'));
      // ดึง info การ์ดแบบเร็วจาก DOM (หรือเก็บแคชตอนโหลด)
      const cardEl = add.closest('.card');
      const name = cardEl.querySelector('.title').textContent;
      const price = Number(cardEl.querySelector('.price').textContent.replace(/[^\d.]/g,''));
      addToCart({ id, name, price });
    }
    if (del) {
      const id = Number(del.getAttribute('data-del'));
      removeOne(id);
    }
  });

  btnOrder?.addEventListener('click', async () => {
    orderMsg.textContent = 'กำลังส่งคำสั่งซื้อ...';
    const items = [...cart.values()].map(({product, qty}) => ({ product_id: product.id, qty }));
    const note = document.getElementById('note')?.value || '';
    try {
      const res = await api('/orders', { method:'POST', body: JSON.stringify({ items, note }) });
      orderMsg.textContent = `สั่งซื้อสำเร็จ! เลขที่ออเดอร์ #${res.order_id} รวม ฿${res.total.toFixed(2)}`;
      cart.clear(); renderCart();
      setTimeout(()=> orderMsg.textContent = '', 2500);
    } catch (e) {
      orderMsg.textContent = e.error || 'สั่งซื้อไม่สำเร็จ';
      orderMsg.style.color = '#b04';
    }
  });

  btnLogout?.addEventListener('click', logout);
}
