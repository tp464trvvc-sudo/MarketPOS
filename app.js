// ========== SUPABASE YAPILANDIRMASI ==========
const SUPABASE_URL = 'https://egbuujayjmjmgrdhdmxy.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVnYnV1amF5am1qbWdyeHFpa2JtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyNTE5MTMsImV4cCI6MjA5MjgyNzkxM30.OEG4eSgsRAUSDcij9uhHhuLF27bXiIzDrT7lmcZ9ieU';

let supabase = null;
let useLocalFallback = false;

// Varsayılan veriler
const DEFAULT_PRODUCTS = [
  { id: 1, name: "Bira", category: "alkol", variants: [{ id: "v1", size: "33cl", price: 35, stock: 20 }, { id: "v2", size: "50cl", price: 50, stock: 15 }] },
  { id: 2, name: "Viski", category: "alkol", variants: [{ id: "v3", size: "35cl", price: 400, stock: 10 }, { id: "v4", size: "70cl", price: 750, stock: 5 }] },
  { id: 3, name: "Marlboro", category: "sigara", variants: [{ id: "v5", size: "Paket", price: 60, stock: 30 }] },
  { id: 4, name: "Coca Cola", category: "icecek", variants: [{ id: "v6", size: "33cl", price: 15, stock: 50 }] }
];

const DEFAULT_CATEGORIES = [
  { name: "alkol", icon: "🍺" }, { name: "sigara", icon: "🚬" }, { name: "paketli", icon: "🍫" },
  { name: "icecek", icon: "🥤" }, { name: "temel", icon: "🥫" }
];

const DEFAULT_USERS = [
  { username: "admin", password: "1234", role: "admin" },
  { username: "kasiyer", password: "1234", role: "user" }
];

let currentUser = null;
let products = [], categories = [], cart = [], logs = [];
let kasa = 0, toplamCiro = 0, toplamGider = 0, gunlukCiro = 0, gunlukGider = 0, currentCategory = "alkol";
let editingProductId = null, editingVariantProductId = null, editingVariantId = null, pendingNewProduct = null, editingCategoryName = null;
let currentCountOrder = null, selectedCountOrderId = null;

// ========== SUPABASE BAĞLANTISI ==========
async function initSupabase() {
  return new Promise((resolve) => {
    // Eğer zaten yüklendiyse
    if (window.supabase) {
      try {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        testSupabaseConnection().then(resolve);
      } catch(e) {
        console.error('Supabase oluşturma hatası:', e);
        useLocalFallback = true;
        resolve(false);
      }
      return;
    }

    // Supabase script'ini yükle
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    
    script.onload = function() {
      try {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        testSupabaseConnection().then(resolve);
      } catch(e) {
        console.error('Supabase oluşturma hatası:', e);
        useLocalFallback = true;
        resolve(false);
      }
    };
    
    script.onerror = function() {
      console.warn('⚠️ Supabase script yüklenemedi, localStorage modu aktif');
      useLocalFallback = true;
      resolve(false);
    };
    
    document.head.appendChild(script);

    // 5 saniye timeout
    setTimeout(() => {
      if (supabase === null) {
        console.warn('⏰ Supabase zaman aşımı, localStorage modu aktif');
        useLocalFallback = true;
        resolve(false);
      }
    }, 5000);
  });
}

async function testSupabaseConnection() {
  if (!supabase) {
    useLocalFallback = true;
    return false;
  }
  
  try {
    const { error } = await supabase.from('categories').select('count', { count: 'exact' }).limit(1);
    if (error) {
      console.warn('⚠️ Supabase bağlantı hatası:', error.message);
      useLocalFallback = true;
      return false;
    }
    console.log('✅ Supabase bağlantısı başarılı');
    useLocalFallback = false;
    subscribeToRealtimeUpdates();
    return true;
  } catch(e) {
    console.warn('⚠️ Supabase bağlantı hatası:', e);
    useLocalFallback = true;
    return false;
  }
}

function subscribeToRealtimeUpdates() {
  if (!supabase || useLocalFallback) return;
  
  try {
    supabase.channel('all-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, async () => {
        await loadProducts();
        if (document.getElementById('pos-screen').style.display !== 'none') renderAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cash_register' }, async () => {
        await loadKasa();
        if (document.getElementById('pos-screen').style.display !== 'none') renderAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, async () => {
        await loadCategories();
        updateCategoryMenu();
      })
      .subscribe();
  } catch(e) {
    console.warn('Realtime dinleme başlatılamadı:', e);
  }
}

// ========== VERİ YÜKLEME/KAYDETME (HİBRİT) ==========
async function loadProducts() {
  if (!useLocalFallback && supabase) {
    try {
      const { data, error } = await supabase.from('products').select('*');
      if (!error && data) {
        products = data;
        localStorage.setItem("market_products", JSON.stringify(data)); // Yedekle
        return;
      }
    } catch(e) {
      console.warn('Supabase yükleme hatası, localStorage kullanılıyor');
    }
  }
  
  // LocalStorage'dan yükle
  const localData = localStorage.getItem("market_products");
  products = localData ? JSON.parse(localData) : JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
}

async function saveProducts() {
  // Her zaman localStorage'a kaydet
  localStorage.setItem("market_products", JSON.stringify(products));
  
  // Supabase'e de kaydetmeyi dene
  if (!useLocalFallback && supabase) {
    try {
      await supabase.from('products').delete().neq('id', 0);
      for (const p of products) {
        await supabase.from('products').insert({ id: p.id, name: p.name, category: p.category, variants: p.variants });
      }
    } catch(e) {
      console.warn('Supabase kaydetme hatası, sadece local kaydedildi');
    }
  }
}

async function loadCategories() {
  if (!useLocalFallback && supabase) {
    try {
      const { data, error } = await supabase.from('categories').select('*');
      if (!error && data) {
        categories = data;
        localStorage.setItem("market_categories", JSON.stringify(data));
        return;
      }
    } catch(e) {}
  }
  
  const localData = localStorage.getItem("market_categories");
  categories = localData ? JSON.parse(localData) : JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
}

async function saveCategories() {
  localStorage.setItem("market_categories", JSON.stringify(categories));
  
  if (!useLocalFallback && supabase) {
    try {
      await supabase.from('categories').delete().neq('id', 0);
      for (const c of categories) {
        await supabase.from('categories').insert({ name: c.name, icon: c.icon || '📦' });
      }
    } catch(e) {}
  }
}

async function loadKasa() {
  if (!useLocalFallback && supabase) {
    try {
      const { data, error } = await supabase.from('cash_register').select('*').eq('id', 1).single();
      if (!error && data) {
        kasa = data.balance || 0;
        toplamCiro = data.total_income || 0;
        toplamGider = data.total_expense || 0;
        gunlukCiro = data.daily_income || 0;
        gunlukGider = data.daily_expense || 0;
        localStorage.setItem("market_kasa", JSON.stringify({ kasa, toplamCiro, toplamGider, gunlukCiro, gunlukGider }));
        return;
      }
    } catch(e) {}
  }
  
  const localData = localStorage.getItem("market_kasa");
  if (localData) {
    const d = JSON.parse(localData);
    kasa = d.kasa || 0;
    toplamCiro = d.toplamCiro || 0;
    toplamGider = d.toplamGider || 0;
    gunlukCiro = d.gunlukCiro || 0;
    gunlukGider = d.gunlukGider || 0;
  }
}

async function saveKasa() {
  const kasaData = { kasa, toplamCiro, toplamGider, gunlukCiro, gunlukGider };
  localStorage.setItem("market_kasa", JSON.stringify(kasaData));
  
  if (!useLocalFallback && supabase) {
    try {
      await supabase.from('cash_register').upsert({
        id: 1, balance: kasa, total_income: toplamCiro, total_expense: toplamGider,
        daily_income: gunlukCiro, daily_expense: gunlukGider, last_updated: new Date()
      });
    } catch(e) {}
  }
}

async function loadLogs() {
  const localData = localStorage.getItem("market_logs");
  logs = localData ? JSON.parse(localData) : [];
}

async function saveLog(message, type = 'info') {
  const time = new Date().toLocaleString();
  logs.unshift(`[${time}] ${message}`);
  if (logs.length > 500) logs.pop();
  localStorage.setItem("market_logs", JSON.stringify(logs));
}

async function loadCountOrders() {
  const localData = localStorage.getItem("market_count_orders");
  return localData ? JSON.parse(localData) : [];
}

async function saveCountOrders(orders) {
  localStorage.setItem("market_count_orders", JSON.stringify(orders));
}

function loadUsers() {
  const localData = localStorage.getItem("market_users");
  const users = localData ? JSON.parse(localData) : DEFAULT_USERS;
  if (!localData) localStorage.setItem("market_users", JSON.stringify(DEFAULT_USERS));
  return users;
}

function saveUsers(users) {
  localStorage.setItem("market_users", JSON.stringify(users));
}

async function saveNotification(username, message, type = 'info') {
  let notifications = localStorage.getItem(`notifications_${username}`);
  notifications = notifications ? JSON.parse(notifications) : [];
  notifications.unshift({ id: Date.now(), message, type, createdAt: new Date().toISOString(), read: false });
  localStorage.setItem(`notifications_${username}`, JSON.stringify(notifications));
}

async function loadNotifications(username) {
  const data = localStorage.getItem(`notifications_${username}`);
  return data ? JSON.parse(data) : [];
}

// ========== YARDIMCI ==========
function showModal(id) { document.getElementById(id).style.display = "block"; document.getElementById("modal-overlay").style.display = "block"; }
function closeModal(id) { document.getElementById(id).style.display = "none"; document.getElementById("modal-overlay").style.display = "none"; }

function showToast(message, type = "info") {
  const toast = document.createElement("div");
  const colors = { success: "#27ae60", error: "#e74c3c", warning: "#f39c12", info: "#667eea" };
  const icons = { success: "✅", error: "❌", warning: "⚠️", info: "🔔" };
  toast.style.cssText = `position:fixed; bottom:20px; right:20px; background:${colors[type]}; color:white; padding:12px 20px; border-radius:10px; z-index:10001; animation:slideIn 0.3s ease; max-width:350px;`;
  toast.innerHTML = `<div style="display:flex; align-items:center; gap:10px;"><span>${icons[type]}</span><span>${message}</span></div>`;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.animation = "slideOut 0.3s ease"; setTimeout(() => toast.remove(), 300); }, 4000);
}

// ========== KULLANICI ==========
async function login() {
  const username = document.getElementById("login-username").value.trim();
  const password = document.getElementById("login-password").value;
  
  if (supabase === null && !useLocalFallback) {
    document.getElementById("login-error").textContent = "Sunucuya bağlanılıyor... Lütfen bekleyin.";
    await initSupabase();
    document.getElementById("login-error").textContent = "";
  }
  
  const users = loadUsers();
  const user = users.find(u => u.username === username && u.password === password);
  
  if (!user) {
    document.getElementById("login-error").textContent = "Hatalı kullanıcı adı veya şifre!";
    return;
  }
  
  currentUser = user;
  await loadAllData();
  
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("pos-screen").style.display = "block";
  document.getElementById("user-name-display").textContent = ` ${currentUser.username}`;
  document.getElementById("user-role-badge").textContent = currentUser.role === "admin" ? "👑 Admin" : "👤 Kasiyer";
  document.getElementById("adminPanelBtn").style.display = currentUser.role === "admin" ? "inline-block" : "none";
  document.getElementById("countOrderBtn").style.display = currentUser.role === "admin" ? "none" : "inline-block";
  
  renderAll();
  updateCategoryMenu();
  updateCategorySelects();
  displayCategoryList();
  updateProductListDisplay();
  updateProductSelects();
  showNotificationPanel();
  updateCountOrdersList();
  
  showToast(`Hoş geldin ${currentUser.username}! ${useLocalFallback ? '(Çevrimdışı mod)' : '(Çevrimiçi)'}`, "success");
}

async function loadAllData() {
  await loadProducts();
  await loadCategories();
  await loadKasa();
  await loadLogs();
}

function logout() {
  currentUser = null;
  document.getElementById("pos-screen").style.display = "none";
  document.getElementById("admin-screen").style.display = "none";
  document.getElementById("count-screen").style.display = "none";
  document.getElementById("login-screen").style.display = "flex";
  document.getElementById("login-username").value = "";
  document.getElementById("login-password").value = "";
  document.getElementById("login-error").textContent = "";
}

// ========== BILDIRIM ==========
async function showNotificationPanel() {
  if (!currentUser) return;
  const notifications = await loadNotifications(currentUser.username);
  const unreadCount = notifications.filter(n => !n.read).length;
  const container = document.getElementById("notification-container");
  if (!container) return;

  const bellIcon = unreadCount > 0 ? '🔔' : '🔕';
  container.innerHTML = `
    <div class="notification-bell" id="notificationBell">${bellIcon} ${unreadCount > 0 ? `<span class="notification-badge">${unreadCount}</span>` : ''}</div>
    <div id="notificationList" class="notification-list" style="display:none;">
      <div class="notification-header"><strong>Bildirimler</strong><button id="markAllReadBtn" style="font-size:0.7rem; padding:4px 8px;">Tümünü Okundu</button></div>
      ${notifications.length === 0 ? '<div style="padding:12px;">Bildirim yok</div>' : notifications.map(n => `
        <div class="notification-item ${n.read ? 'read' : 'unread'}" data-id="${n.id}">
          <div class="notification-message">${n.message}</div>
          <div class="notification-time">${new Date(n.createdAt).toLocaleString()}</div>
        </div>
      `).join('')}
    </div>
  `;
  
  document.getElementById("notificationBell").onclick = () => {
    const list = document.getElementById("notificationList");
    list.style.display = list.style.display === "none" ? "block" : "none";
  };
  
  document.querySelectorAll(".notification-item").forEach(el => {
    el.onclick = async () => {
      let notifs = await loadNotifications(currentUser.username);
      notifs = notifs.map(n => n.id == el.dataset.id ? {...n, read: true} : n);
      localStorage.setItem(`notifications_${currentUser.username}`, JSON.stringify(notifs));
      showNotificationPanel();
    };
  });
  
  const markBtn = document.getElementById("markAllReadBtn");
  if (markBtn) {
    markBtn.onclick = async () => {
      let notifs = await loadNotifications(currentUser.username);
      notifs = notifs.map(n => ({...n, read: true}));
      localStorage.setItem(`notifications_${currentUser.username}`, JSON.stringify(notifs));
      showNotificationPanel();
    };
  }
}

// ========== SAYIM EMIRLERI ==========
async function openCountOrders() {
  const orders = await loadCountOrders();
  const pending = orders.filter(o => o.status === "pending" && o.targetUser === currentUser.username);
  if (!pending.length) { showToast("Bekleyen sayım emriniz yok.", "warning"); return; }
  currentCountOrder = pending[0];
  document.getElementById("pos-screen").style.display = "none";
  document.getElementById("count-screen").style.display = "block";
  document.getElementById("count-id").textContent = currentCountOrder.id;
  document.getElementById("count-products-list").innerHTML = currentCountOrder.items.map((item, idx) => `
    <div class="count-item">
      <div class="count-item-info"><div class="count-item-name">${item.productName}</div><div class="count-item-size">${item.size}</div></div>
      <div class="count-item-input"><input type="number" id="count-input-${idx}" placeholder="Sayı" value="${item.counted || ''}"></div>
    </div>
  `).join('');
}

async function submitCountOrder() {
  let error = false;
  currentCountOrder.items.forEach((item, idx) => {
    const val = parseInt(document.getElementById(`count-input-${idx}`).value);
    if (isNaN(val) || val < 0) { alert(`${item.productName} için geçerli sayı girin!`); error = true; }
    else item.counted = val;
  });
  if (error) return;
  currentCountOrder.status = "completed";
  currentCountOrder.completedAt = new Date().toISOString();
  currentCountOrder.completedBy = currentUser.username;
  let orders = await loadCountOrders();
  const idx = orders.findIndex(o => o.id === currentCountOrder.id);
  if (idx !== -1) orders[idx] = currentCountOrder;
  await saveCountOrders(orders);
  await saveLog(`Sayım emri #${currentCountOrder.id} tamamlandı.`, 'count');
  await saveNotification(currentUser.username, `Sayım emri #${currentCountOrder.id} tamamlandı!`, 'success');
  document.getElementById("count-screen").style.display = "none";
  document.getElementById("pos-screen").style.display = "block";
  renderAll();
  showToast("Sayım tamamlandı!", "success");
}

function backToPos() {
  document.getElementById("count-screen").style.display = "none";
  document.getElementById("pos-screen").style.display = "block";
  renderAll();
}

async function createCountOrder() {
  if (currentUser?.role !== "admin") return;
  const target = document.getElementById("count-target-user").value;
  if (!target) { alert("Kasiyer seçin!"); return; }
  const items = [];
  products.forEach(p => { p.variants.forEach(v => { items.push({ productId: p.id, productName: p.name, size: v.size, theoreticalStock: v.stock, counted: null }); }); });
  const newOrder = { id: Date.now(), createdAt: new Date().toISOString(), createdBy: currentUser.username, targetUser: target, status: "pending", items };
  let orders = await loadCountOrders();
  orders.push(newOrder);
  await saveCountOrders(orders);
  await saveLog(`Yeni sayım emri: ${target}`, 'admin');
  await saveNotification(target, `📋 Yeni sayım emri #${newOrder.id}`, 'warning');
  updateCountOrdersList();
  alert("Sayım emri oluşturuldu!");
}

async function updateCountOrdersList() {
  if (currentUser?.role !== "admin") return;
  const container = document.getElementById("count-orders-list");
  if (!container) return;
  const orders = await loadCountOrders();
  if (!orders.length) { container.innerHTML = "<p>Sayım emri yok</p>"; return; }
  container.innerHTML = "<h4>📋 Sayım Emirleri</h4>" + orders.map(o => {
    let statusClass = "", statusText = "";
    if (o.status === "pending") { statusClass = "count-status-pending"; statusText = "⏳ Beklemede"; }
    else if (o.status === "completed") { statusClass = "count-status-completed"; statusText = "✅ Tamamlandı"; }
    else if (o.status === "approved") { statusClass = "count-status-approved"; statusText = "✓ Onaylandı"; }
    return `<div class="count-card"><div><strong>#${o.id}</strong><span class="${statusClass}">${statusText}</span></div><div><small>Kasiyer: ${o.targetUser}</small></div><div><button class="btn-warning" data-id="${o.id}">📊 Detay</button>${o.status === "completed" ? `<button class="btn-success" data-approve="${o.id}">✅ Onayla</button>` : ''}</div></div>`;
  }).join('');
  document.querySelectorAll(".btn-warning[data-id]").forEach(btn => { btn.onclick = () => viewCountOrderDetail(parseInt(btn.dataset.id)); });
  document.querySelectorAll(".btn-success[data-approve]").forEach(btn => { btn.onclick = () => approveCountOrderFromList(parseInt(btn.dataset.approve)); });
}

async function viewCountOrderDetail(id) {
  const orders = await loadCountOrders();
  const order = orders.find(o => o.id === id);
  if (!order) return;
  selectedCountOrderId = id;
  document.getElementById("count-detail-content").innerHTML = `
    <p>Kasiyer: ${order.targetUser}</p>
    <table class="count-detail-table"><thead><tr><th>Ürün</th><th>Teorik</th><th>Gerçek</th><th>Fark</th></tr></thead>
    <tbody>${order.items.map(item => `<tr><td>${item.productName} (${item.size})</td><td>${item.theoreticalStock}</td><td>${item.counted !== null ? item.counted : '?'}</td><td>${item.counted !== null ? item.counted - item.theoreticalStock : '-'}</td></tr>`).join('')}</tbody></table>
  `;
  showModal("count-detail-modal");
}

function approveCountOrderFromList(id) { selectedCountOrderId = id; viewCountOrderDetail(id); }

async function approveCountOrder() {
  let orders = await loadCountOrders();
  const order = orders.find(o => o.id === selectedCountOrderId);
  if (!order || order.status !== "completed") { closeModal("count-detail-modal"); return; }
  order.items.forEach(item => {
    if (item.counted !== null) {
      const p = products.find(p => p.id === item.productId);
      if (p) { const v = p.variants.find(v => v.size === item.size); if (v) v.stock = item.counted; }
    }
  });
  order.status = "approved";
  const idx = orders.findIndex(o => o.id === selectedCountOrderId);
  if (idx !== -1) orders[idx] = order;
  await saveCountOrders(orders);
  await saveProducts();
  updateCountOrdersList();
  updateProductSelects();
  updateProductListDisplay();
  renderAll();
  closeModal("count-detail-modal");
  alert("Sayım onaylandı!");
}

async function rejectCountOrder() {
  let orders = await loadCountOrders();
  const order = orders.find(o => o.id === selectedCountOrderId);
  if (!order) { closeModal("count-detail-modal"); return; }
  order.status = "pending";
  order.items.forEach(item => item.counted = null);
  const idx = orders.findIndex(o => o.id === selectedCountOrderId);
  if (idx !== -1) orders[idx] = order;
  await saveCountOrders(orders);
  updateCountOrdersList();
  closeModal("count-detail-modal");
  alert("Sayım reddedildi!");
}

// ========== KATEGORI ==========
function updateCategoryMenu() {
  const m = document.getElementById("category-menu");
  if (m) m.innerHTML = categories.map(c => `<button data-cat="${c.name}">${c.icon || '📦'} ${c.name}</button>`).join('');
  document.querySelectorAll("#category-menu button").forEach(btn => { btn.onclick = () => { currentCategory = btn.dataset.cat; renderProducts(); }; });
}

function updateCategorySelects() {
  ["new-product-category", "edit-product-category"].forEach(id => {
    const s = document.getElementById(id);
    if (s) s.innerHTML = categories.map(c => `<option value="${c.name}">${c.icon || '📦'} ${c.name}</option>`).join('');
  });
}

function displayCategoryList() {
  if (currentUser?.role !== "admin") return;
  const c = document.getElementById("category-list-container");
  if (!c) return;
  c.innerHTML = "<h4>📋 Kategoriler</h4>" + categories.map(cat => `<div class="category-card"><div><span>${cat.icon || '📦'}</span> <strong>${cat.name}</strong></div><div><button class="btn-warning" data-edit="${cat.name}">✏️</button> <button class="btn-danger" data-del="${cat.name}">🗑️</button></div></div>`).join('');
  document.querySelectorAll("[data-edit]").forEach(btn => { btn.onclick = () => openEditCategoryModal(btn.dataset.edit); });
  document.querySelectorAll("[data-del]").forEach(btn => { btn.onclick = () => deleteCategory(btn.dataset.del); });
}

async function addCategory() {
  if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
  const name = document.getElementById("new-category-name").value.trim().toLowerCase();
  const icon = document.getElementById("new-category-icon").value.trim();
  if (!name) { alert("Kategori adı girin!"); return; }
  if (categories.find(c => c.name === name)) { alert("Zaten var!"); return; }
  categories.push({ name, icon: icon || "📦" });
  await saveCategories();
  updateCategoryMenu();
  updateCategorySelects();
  displayCategoryList();
  alert(`"${name}" eklendi!`);
}

function openEditCategoryModal(name) {
  const cat = categories.find(c => c.name === name);
  if (!cat) return;
  editingCategoryName = name;
  document.getElementById("edit-category-name").value = cat.name;
  document.getElementById("edit-category-icon").value = cat.icon || '';
  showModal("edit-category-modal");
}

async function saveCategoryEdit() {
  const newName = document.getElementById("edit-category-name").value.trim().toLowerCase();
  const newIcon = document.getElementById("edit-category-icon").value.trim();
  if (!newName) { alert("Gerekli!"); return; }
  const cat = categories.find(c => c.name === editingCategoryName);
  const oldName = editingCategoryName;
  cat.name = newName; cat.icon = newIcon || '📦';
  products.forEach(p => { if (p.category === oldName) p.category = newName; });
  if (currentCategory === oldName) currentCategory = newName;
  await saveCategories();
  await saveProducts();
  updateCategoryMenu();
  updateCategorySelects();
  displayCategoryList();
  renderAll();
  closeModal("edit-category-modal");
}

async function deleteCategory(name) {
  if (currentUser?.role !== "admin") return;
  if (!confirm(`${name} silinsin mi?`)) return;
  products = products.filter(p => p.category !== name);
  categories = categories.filter(c => c.name !== name);
  if (currentCategory === name && categories.length) currentCategory = categories[0].name;
  await saveCategories();
  await saveProducts();
  updateCategoryMenu();
  updateCategorySelects();
  displayCategoryList();
  updateProductListDisplay();
  renderAll();
}

// ========== URUN ==========
function updateProductListDisplay() {
  if (currentUser?.role !== "admin") return;
  const c = document.getElementById("product-list-container");
  if (!c) return;
  c.innerHTML = "<h4>📋 Ürünler</h4>" + products.map(p => `
    <div class="product-admin-card"><div><strong>${p.name}</strong> (${p.category})</div>
    <div><button class="btn-warning" data-edit="${p.id}">✏️</button> <button class="btn-danger" data-del="${p.id}">🗑️</button></div>
    <div style="width:100%">${p.variants.map(v => `<span class="variant-tag">${v.size} - ${v.price}₺ (${v.stock}) <button class="btn-warning" data-var-edit="${p.id}|${v.id}">✏️</button> <button class="btn-danger" data-var-del="${p.id}|${v.id}">🗑️</button></span>`).join('')} <button class="add-variant" data-pid="${p.id}">+ Varyant</button></div></div>
  `).join('');
  document.querySelectorAll("[data-edit]").forEach(btn => { btn.onclick = () => openEditProductModal(parseInt(btn.dataset.edit)); });
  document.querySelectorAll("[data-del]").forEach(btn => { btn.onclick = () => deleteProduct(parseInt(btn.dataset.del)); });
  document.querySelectorAll("[data-var-edit]").forEach(btn => { const [pid, vid] = btn.dataset.varEdit.split("|"); btn.onclick = () => editVariant(parseInt(pid), vid); });
  document.querySelectorAll("[data-var-del]").forEach(btn => { const [pid, vid] = btn.dataset.varDel.split("|"); btn.onclick = () => deleteVariant(parseInt(pid), vid); });
  document.querySelectorAll(".add-variant").forEach(btn => { btn.onclick = () => addVariantToProduct(parseInt(btn.dataset.pid)); });
}

function updateProductSelects() {
  const s = document.getElementById("stock-product");
  if (s) s.innerHTML = products.flatMap(p => p.variants.map((v, i) => `<option value="${p.id}-${i}">${p.name} (${v.size}) - Stok: ${v.stock}</option>`)).join('');
}

function openEditProductModal(id) {
  const p = products.find(p => p.id === id);
  if (!p) return;
  editingProductId = id;
  document.getElementById("edit-product-name").value = p.name;
  document.getElementById("edit-product-category").value = p.category;
  showModal("edit-product-modal");
}

async function saveProductEdit() {
  const newName = document.getElementById("edit-product-name").value.trim();
  const newCat = document.getElementById("edit-product-category").value;
  const p = products.find(p => p.id === editingProductId);
  p.name = newName; p.category = newCat;
  await saveProducts();
  updateProductListDisplay();
  updateProductSelects();
  renderAll();
  closeModal("edit-product-modal");
}

async function deleteProduct(id) {
  if (!confirm("Ürün silinsin mi?")) return;
  products = products.filter(p => p.id !== id);
  await saveProducts();
  updateProductListDisplay();
  updateProductSelects();
  renderAll();
}

// ========== VARYANT ==========
function addVariantToProduct(id) {
  editingVariantProductId = id; editingVariantId = null;
  document.getElementById("modal-title").textContent = `${products.find(p => p.id === id).name} - Yeni Varyant`;
  document.getElementById("variant-size").value = "";
  document.getElementById("variant-price").value = "";
  document.getElementById("variant-stock").value = "";
  showModal("variant-modal");
}

function editVariant(pid, vid) {
  editingVariantProductId = pid; editingVariantId = vid;
  const p = products.find(p => p.id === pid);
  const v = p.variants.find(v => v.id === vid);
  document.getElementById("modal-title").textContent = `${p.name} - Varyant Düzenle`;
  document.getElementById("variant-size").value = v.size;
  document.getElementById("variant-price").value = v.price;
  document.getElementById("variant-stock").value = v.stock;
  showModal("variant-modal");
}

async function deleteVariant(pid, vid) {
  if (!confirm("Varyant silinsin mi?")) return;
  const p = products.find(p => p.id === pid);
  p.variants = p.variants.filter(v => v.id !== vid);
  if (!p.variants.length) products = products.filter(p => p.id !== pid);
  await saveProducts();
  updateProductListDisplay();
  updateProductSelects();
  renderAll();
}

async function saveVariant() {
  const size = document.getElementById("variant-size").value.trim();
  const price = parseFloat(document.getElementById("variant-price").value);
  const stock = parseInt(document.getElementById("variant-stock").value);
  if (!size || isNaN(price) || isNaN(stock)) { alert("Tüm alanları doldurun!"); return; }
  
  if (pendingNewProduct) {
    const newId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
    products.push({ id: newId, name: pendingNewProduct.name, category: pendingNewProduct.category, variants: [{ id: "v" + Date.now(), size, price, stock }] });
    pendingNewProduct = null;
    document.getElementById("new-product-name").value = "";
    document.getElementById("new-product-category").value = "";
  } else if (editingVariantId) {
    const p = products.find(p => p.id === editingVariantProductId);
    const v = p.variants.find(v => v.id === editingVariantId);
    v.size = size; v.price = price; v.stock = stock;
  } else {
    const p = products.find(p => p.id === editingVariantProductId);
    p.variants.push({ id: "v" + Date.now(), size, price, stock });
  }
  
  await saveProducts();
  closeModal("variant-modal");
  updateProductSelects();
  updateProductListDisplay();
  updateCategoryMenu();
  renderAll();
}

function showAddVariantModal() {
  const name = document.getElementById("new-product-name").value.trim();
  const cat = document.getElementById("new-product-category").value;
  if (!name || !cat) { alert("Ürün adı ve kategori seçin!"); return; }
  pendingNewProduct = { name, category: cat };
  document.getElementById("modal-title").textContent = `${name} - İlk Varyant`;
  document.getElementById("variant-size").value = "";
  document.getElementById("variant-price").value = "";
  document.getElementById("variant-stock").value = "";
  showModal("variant-modal");
}

// ========== KASA ==========
function renderProducts() {
  const list = document.getElementById("product-list");
  if (!list) return;
  const filtered = products.filter(p => p.category === currentCategory);
  if (!filtered.length) { list.innerHTML = "<p>Ürün yok</p>"; return; }
  list.innerHTML = filtered.flatMap(p => p.variants.map((v, i) => `
    <div class="product"><div class="product-info"><div class="product-name">${p.name}</div><div class="product-details">${v.size}</div><div class="product-stock ${v.stock <= 5 ? 'stock-low' : ''}">Stok: ${v.stock}</div></div>
    <div><div class="product-price">${v.price} ₺</div><button class="add-to-cart" data-pid="${p.id}" data-vidx="${i}" ${v.stock <= 0 ? 'disabled' : ''}>Ekle</button></div></div>
  `).join(''));
  document.querySelectorAll(".add-to-cart").forEach(btn => { btn.onclick = () => addToCart(parseInt(btn.dataset.pid), parseInt(btn.dataset.vidx)); });
}

function addToCart(pid, vidx) {
  const p = products.find(p => p.id === pid);
  const v = p.variants[vidx];
  if (v.stock <= 0) { alert("Stok yok!"); return; }
  const existing = cart.find(i => i.productId === pid && i.variantIndex === vidx);
  if (existing) existing.qty++;
  else cart.push({ productId: pid, variantIndex: vidx, name: p.name, size: v.size, price: v.price, qty: 1 });
  v.stock--;
  saveProducts();
  renderAll();
}

function renderCart() {
  const list = document.getElementById("cart-list");
  if (!list) return;
  let total = 0;
  list.innerHTML = cart.map((item, idx) => {
    total += item.price * item.qty;
    return `<div class="cart-item"><div><strong>${item.name}</strong> (${item.size})<br>${item.price}₺ x ${item.qty} = ${item.price * item.qty}₺</div><button class="remove-from-cart" data-idx="${idx}">🗑️</button></div>`;
  }).join('');
  document.getElementById("total").textContent = total;
  document.querySelectorAll(".remove-from-cart").forEach(btn => { btn.onclick = () => removeFromCart(parseInt(btn.dataset.idx)); });
}

function removeFromCart(idx) {
  const item = cart[idx];
  const p = products.find(p => p.id === item.productId);
  p.variants[item.variantIndex].stock += item.qty;
  cart.splice(idx, 1);
  saveProducts();
  renderAll();
}

function openPaymentModal() {
  if (!cart.length) { alert("Sepet boş!"); return; }
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById("modal-total").textContent = total;
  document.getElementById("payment-amount").value = total;
  document.getElementById("payment-note").value = "";
  showModal("payment-modal");
}

async function processPayment() {
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const paid = parseFloat(document.getElementById("payment-amount").value);
  const note = document.getElementById("payment-note").value.trim();
  if (!note) { alert("Açıklama girin!"); return; }
  if (isNaN(paid) || paid < total) { alert("Geçersiz tutar!"); return; }
  const change = paid - total;
  kasa += total;
  toplamCiro += total;
  gunlukCiro += total;
  cart = [];
  await saveKasa();
  await saveProducts();
  closeModal("payment-modal");
  renderAll();
  alert(`Ödeme alındı!\nParaüstü: ${change}₺\n${note}`);
}

function openExpenseModal() {
  document.getElementById("expense-amount").value = "";
  document.getElementById("expense-note").value = "";
  showModal("expense-modal");
}

async function processExpense() {
  const amount = parseFloat(document.getElementById("expense-amount").value);
  const note = document.getElementById("expense-note").value.trim();
  if (!note) { alert("Açıklama girin!"); return; }
  if (isNaN(amount) || amount <= 0) { alert("Geçerli tutar!"); return; }
  kasa -= amount;
  toplamGider += amount;
  gunlukGider += amount;
  await saveKasa();
  closeModal("expense-modal");
  renderAll();
  alert(`Gider: ${amount}₺\nKalan: ${kasa}₺`);
}

function showDailyReport() {
  alert(`📊 GÜNLÜK RAPOR\nCiro: ${gunlukCiro}₺\nGider: ${gunlukGider}₺\nNet: ${gunlukCiro - gunlukGider}₺\nKasa: ${kasa}₺`);
}

async function resetKasa() {
  if (currentUser?.role !== "admin") return;
  const pass = prompt("Şifre:");
  if (pass !== "1234") { alert("Hatalı!"); return; }
  kasa = 0; toplamCiro = 0; toplamGider = 0; gunlukCiro = 0; gunlukGider = 0;
  await saveKasa();
  renderAll();
  alert("Gün sonu tamamlandı!");
}

// ========== ADMIN ==========
function openAdmin() {
  if (currentUser?.role !== "admin") return;
  document.getElementById("pos-screen").style.display = "none";
  document.getElementById("admin-screen").style.display = "block";
  updateCategorySelects();
  displayCategoryList();
  updateProductListDisplay();
  updateProductSelects();
  updateAdminStats();
  updateUserList();
  updateCountOrdersList();
}

function closeAdmin() {
  document.getElementById("admin-screen").style.display = "none";
  document.getElementById("pos-screen").style.display = "block";
  renderAll();
}

function updateAdminStats() {
  document.getElementById("admin-kasa").textContent = kasa.toFixed(2);
  document.getElementById("admin-ciro").textContent = toplamCiro.toFixed(2);
  document.getElementById("admin-gider").textContent = toplamGider.toFixed(2);
}

function updateUserList() {
  if (currentUser?.role !== "admin") return;
  const users = loadUsers();
  const container = document.getElementById("user-list-container");
  if (!container) return;
  const targetSelect = document.getElementById("count-target-user");
  if (targetSelect) targetSelect.innerHTML = '<option value="">Kasiyer Seçin</option>' + users.filter(u => u.role === "user").map(u => `<option value="${u.username}">👤 ${u.username}</option>`).join('');
  container.innerHTML = users.map(user => `
    <div class="user-card"><div><strong>${user.username}</strong> <span class="user-role-${user.role}">${user.role === "admin" ? "👑 Admin" : "👤 Kasiyer"}</span></div>
    <div><button class="btn-warning" data-change="${user.username}">🔑 Şifre</button>${user.username !== currentUser.username ? `<button class="btn-danger" data-del="${user.username}">🗑️</button>` : ''}</div></div>
  `).join('');
  document.querySelectorAll("[data-change]").forEach(btn => { btn.onclick = () => changeUserPassword(btn.dataset.change); });
  document.querySelectorAll("[data-del]").forEach(btn => { btn.onclick = () => deleteUser(btn.dataset.del); });
}

function addUser() {
  const username = document.getElementById("new-username").value.trim();
  const password = document.getElementById("new-user-password").value;
  const role = document.getElementById("new-user-role").value;
  if (!username || !password) { alert("Doldurun!"); return; }
  const users = loadUsers();
  if (users.find(u => u.username === username)) { alert("Zaten var!"); return; }
  users.push({ username, password, role });
  saveUsers(users);
  updateUserList();
  alert("Eklendi!");
}

function changeUserPassword(username) {
  const newPass = prompt("Yeni şifre:");
  if (!newPass) return;
  const users = loadUsers();
  const user = users.find(u => u.username === username);
  if (user) user.password = newPass;
  saveUsers(users);
  alert("Şifre güncellendi!");
}

function deleteUser(username) {
  if (username === currentUser.username) { alert("Kendini silemezsin!"); return; }
  const users = loadUsers();
  saveUsers(users.filter(u => u.username !== username));
  updateUserList();
}

async function secureAddStock() {
  if (currentUser?.role !== "admin") return;
  const pass = prompt("Şifre:");
  if (pass !== "1234") return;
  const val = document.getElementById("stock-product").value;
  const amount = parseInt(document.getElementById("stock-amount").value);
  if (!val || !amount) { alert("Seçin!"); return; }
  const [id, idx] = val.split("-").map(Number);
  const p = products.find(p => p.id === id);
  p.variants[idx].stock += amount;
  await saveProducts();
  renderAll();
  updateProductSelects();
  updateProductListDisplay();
  document.getElementById("stock-amount").value = "";
}

function showLogs() {
  document.getElementById("log-list").innerHTML = logs.slice(0, 100).map(log => `<li>${log}</li>`).join('');
}

async function resetToDefault() {
  if (currentUser?.role !== "admin") return;
  const pass = prompt("Şifre:");
  if (pass !== "1234") { alert("Hatalı!"); return; }
  products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
  categories = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
  kasa = 0; toplamCiro = 0; toplamGider = 0; gunlukCiro = 0; gunlukGider = 0; cart = [];
  currentCategory = "alkol";
  localStorage.removeItem("market_count_orders");
  await saveProducts();
  await saveCategories();
  await saveKasa();
  updateCategoryMenu();
  updateCategorySelects();
  displayCategoryList();
  updateProductListDisplay();
  updateProductSelects();
  renderAll();
  closeAdmin();
  alert("Sıfırlandı!");
}

function renderAll() {
  renderProducts();
  renderCart();
  document.getElementById("kasa").textContent = kasa.toFixed(2);
  document.getElementById("today-ciro").textContent = gunlukCiro.toFixed(2);
  document.getElementById("today-gider").textContent = gunlukGider.toFixed(2);
}

// ========== EVENT LISTENERLAR ==========
document.addEventListener("DOMContentLoaded", async () => {
  // Supabase'i başlat
  await initSupabase();
  
  document.getElementById("loginBtn").onclick = login;
  document.getElementById("logoutBtn").onclick = logout;
  document.getElementById("adminPanelBtn").onclick = openAdmin;
  document.getElementById("closeAdminBtn").onclick = closeAdmin;
  document.getElementById("resetDefaultBtn").onclick = resetToDefault;
  document.getElementById("paymentBtn").onclick = openPaymentModal;
  document.getElementById("expenseBtn").onclick = openExpenseModal;
  document.getElementById("countOrderBtn").onclick = openCountOrders;
  document.getElementById("backToPosBtn").onclick = backToPos;
  document.getElementById("submitCountBtn").onclick = submitCountOrder;
  document.getElementById("cancelCountBtn").onclick = backToPos;
  document.getElementById("addUserBtn").onclick = addUser;
  document.getElementById("createCountBtn").onclick = createCountOrder;
  document.getElementById("dailyReportBtn").onclick = showDailyReport;
  document.getElementById("resetKasaBtn").onclick = resetKasa;
  document.getElementById("addCategoryBtn").onclick = addCategory;
  document.getElementById("createProductBtn").onclick = showAddVariantModal;
  document.getElementById("addStockBtn").onclick = secureAddStock;
  document.getElementById("showLogsBtn").onclick = showLogs;
  document.getElementById("paymentConfirmBtn").onclick = processPayment;
  document.getElementById("paymentCloseBtn").onclick = () => closeModal("payment-modal");
  document.getElementById("expenseConfirmBtn").onclick = processExpense;
  document.getElementById("expenseCloseBtn").onclick = () => closeModal("expense-modal");
  document.getElementById("saveCategoryBtn").onclick = saveCategoryEdit;
  document.getElementById("cancelCategoryBtn").onclick = () => closeModal("edit-category-modal");
  document.getElementById("saveProductBtn").onclick = saveProductEdit;
  document.getElementById("cancelProductBtn").onclick = () => closeModal("edit-product-modal");
  document.getElementById("saveVariantBtn").onclick = saveVariant;
  document.getElementById("cancelVariantBtn").onclick = () => closeModal("variant-modal");
  document.getElementById("approveCountBtn").onclick = approveCountOrder;
  document.getElementById("rejectCountBtn").onclick = rejectCountOrder;
  document.getElementById("closeDetailBtn").onclick = () => closeModal("count-detail-modal");
  document.getElementById("login-username").addEventListener("keypress", (e) => { if (e.key === "Enter") login(); });
  document.getElementById("login-password").addEventListener("keypress", (e) => { if (e.key === "Enter") login(); });

  document.getElementById("login-screen").style.display = "flex";
  document.getElementById("pos-screen").style.display = "none";
  document.getElementById("admin-screen").style.display = "none";
  document.getElementById("count-screen").style.display = "none";
});
