// VARSYILAN VERILER (ORTAK)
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
let currentCountOrder = null;
let selectedCountOrderId = null;

// ========== ORTAK VERILER (TÜM KULLANICILAR AYNI) ==========
function loadProducts() {
    const data = localStorage.getItem("market_products");
    products = data ? JSON.parse(data) : JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
}

function saveProducts() {
    localStorage.setItem("market_products", JSON.stringify(products));
}

function loadCategories() {
    const data = localStorage.getItem("market_categories");
    categories = data ? JSON.parse(data) : JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
}

function saveCategories() {
    localStorage.setItem("market_categories", JSON.stringify(categories));
}

function loadKasa() {
    const data = localStorage.getItem("market_kasa");
    kasa = data ? parseFloat(data) : 0;
}

function saveKasa() {
    localStorage.setItem("market_kasa", kasa.toString());
}

function loadToplamCiro() {
    const data = localStorage.getItem("market_toplamCiro");
    toplamCiro = data ? parseFloat(data) : 0;
}

function saveToplamCiro() {
    localStorage.setItem("market_toplamCiro", toplamCiro.toString());
}

function loadToplamGider() {
    const data = localStorage.getItem("market_toplamGider");
    toplamGider = data ? parseFloat(data) : 0;
}

function saveToplamGider() {
    localStorage.setItem("market_toplamGider", toplamGider.toString());
}

function loadGunlukCiro() {
    const data = localStorage.getItem("market_gunlukCiro");
    gunlukCiro = data ? parseFloat(data) : 0;
}

function saveGunlukCiro() {
    localStorage.setItem("market_gunlukCiro", gunlukCiro.toString());
}

function loadGunlukGider() {
    const data = localStorage.getItem("market_gunlukGider");
    gunlukGider = data ? parseFloat(data) : 0;
}

function saveGunlukGider() {
    localStorage.setItem("market_gunlukGider", gunlukGider.toString());
}

function loadLogs() {
    const data = localStorage.getItem("market_logs");
    logs = data ? JSON.parse(data) : [];
}

function saveLogs() {
    localStorage.setItem("market_logs", JSON.stringify(logs));
}

function loadCountOrders() {
    const data = localStorage.getItem("market_count_orders");
    return data ? JSON.parse(data) : [];
}

function saveCountOrders(orders) {
    localStorage.setItem("market_count_orders", JSON.stringify(orders));
}

function checkNewDay() {
    const lastDate = localStorage.getItem("market_last_date");
    const today = new Date().toDateString();
    if (lastDate !== today) {
        if (lastDate) addLog(`YENİ GÜN | Önceki: ${gunlukCiro}₺ ciro, ${gunlukGider}₺ gider`, "admin");
        gunlukCiro = 0;
        gunlukGider = 0;
        saveGunlukCiro();
        saveGunlukGider();
        localStorage.setItem("market_last_date", today);
        addLog(`📅 YENİ GÜN BAŞLANGICI | ${today}`, "admin");
    }
}

function loadAllData() {
    loadProducts();
    loadCategories();
    loadKasa();
    loadToplamCiro();
    loadToplamGider();
    loadGunlukCiro();
    loadGunlukGider();
    loadLogs();
    checkNewDay();
}

function saveAllData() {
    saveProducts();
    saveCategories();
    saveKasa();
    saveToplamCiro();
    saveToplamGider();
    saveGunlukCiro();
    saveGunlukGider();
    saveLogs();
}

// ========== YARDIMCI ==========
function showModal(id) { document.getElementById(id).style.display = "block"; document.getElementById("modal-overlay").style.display = "block"; }
function closeModal(id) { document.getElementById(id).style.display = "none"; document.getElementById("modal-overlay").style.display = "none"; }

function addLog(text, type = "info") {
    const time = new Date().toLocaleString();
    const icon = { payment: "💰", expense: "📉", stock: "📦", admin: "🔐", count: "📋" }[type] || "📝";
    logs.unshift(`[${time}] ${icon} ${text}`);
    if (logs.length > 500) logs.pop();
    saveLogs();
}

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
function loadUsers() {
    const users = localStorage.getItem("market_users");
    if (!users) { localStorage.setItem("market_users", JSON.stringify(DEFAULT_USERS)); return DEFAULT_USERS; }
    return JSON.parse(users);
}

function saveUsers(users) { localStorage.setItem("market_users", JSON.stringify(users)); }

function login() {
    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;
    const users = loadUsers();
    const user = users.find(u => u.username === username && u.password === password);
    if (!user) { document.getElementById("login-error").textContent = "Hatalı kullanıcı adı veya şifre!"; return; }
    currentUser = user;
    loadAllData();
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
function loadNotifications() {
    const notif = localStorage.getItem(`user_${currentUser.username}_notifications`);
    return notif ? JSON.parse(notif) : [];
}

function saveNotifications(notifications) {
    localStorage.setItem(`user_${currentUser.username}_notifications`, JSON.stringify(notifications));
}

function addNotification(message, type = "info") {
    const notifications = loadNotifications();
    notifications.unshift({ id: Date.now(), message, type, createdAt: new Date().toISOString(), read: false });
    saveNotifications(notifications);
    if (document.getElementById("pos-screen").style.display !== "none") showToast(message, type);
    showNotificationPanel();
}

function addNotificationToUser(username, message, type = "info") {
    let notifications = localStorage.getItem(`user_${username}_notifications`);
    notifications = notifications ? JSON.parse(notifications) : [];
    notifications.unshift({ id: Date.now(), message, type, createdAt: new Date().toISOString(), read: false });
    localStorage.setItem(`user_${username}_notifications`, JSON.stringify(notifications));
}

function showNotificationPanel() {
    const notifications = loadNotifications();
    const unreadCount = notifications.filter(n => !n.read).length;
    const container = document.getElementById("notification-container");
    if (!container) return;
    
    const bellIcon = unreadCount > 0 ? '🔔' : '🔕';
    
    container.innerHTML = `
        <div class="notification-bell" id="notificationBell">
            ${bellIcon} ${unreadCount > 0 ? `<span class="notification-badge">${unreadCount}</span>` : ''}
        </div>
        <div id="notificationList" class="notification-list" style="display:none;">
            <div class="notification-header">
                <strong>Bildirimler</strong>
                <button id="markAllReadBtn" style="font-size:0.7rem; padding:4px 8px;">Tümünü Okundu İşaretle</button>
            </div>
            ${notifications.length === 0 ? '<div class="notification-empty">Bildirim yok</div>' : 
                notifications.slice(0, 20).map(n => `
                    <div class="notification-item ${n.read ? 'read' : 'unread'}" data-id="${n.id}">
                        <div class="notification-message">${n.message}</div>
                        <div class="notification-time">${new Date(n.createdAt).toLocaleString()}</div>
                    </div>
                `).join('')
            }
        </div>
    `;
    
    const bell = document.getElementById("notificationBell");
    const list = document.getElementById("notificationList");
    
    if (bell) {
        bell.onclick = () => {
            list.style.display = list.style.display === "none" ? "block" : "none";
        };
    }
    
    document.querySelectorAll(".notification-item").forEach(el => {
        el.onclick = () => {
            let notifs = loadNotifications();
            notifs = notifs.map(n => n.id == el.dataset.id ? { ...n, read: true } : n);
            saveNotifications(notifs);
            showNotificationPanel();
        };
    });
    
    const markBtn = document.getElementById("markAllReadBtn");
    if (markBtn) {
        markBtn.onclick = () => {
            let notifs = loadNotifications();
            notifs = notifs.map(n => ({ ...n, read: true }));
            saveNotifications(notifs);
            showNotificationPanel();
            if (list) list.style.display = "none";
        };
    }
}

// ========== SAYIM EMIRLERI ==========
function openCountOrders() {
    const orders = loadCountOrders();
    const pending = orders.filter(o => o.status === "pending" && o.targetUser === currentUser.username);
    if (!pending.length) { addNotification("Bekleyen sayım emriniz yok.", "warning"); return; }
    currentCountOrder = pending[0];
    document.getElementById("pos-screen").style.display = "none";
    document.getElementById("count-screen").style.display = "block";
    document.getElementById("count-id").textContent = currentCountOrder.id;
    const container = document.getElementById("count-products-list");
    if (container) container.innerHTML = currentCountOrder.items.map((item, idx) => `
        <div class="count-item">
            <div class="count-item-info"><div class="count-item-name">${item.productName}</div><div class="count-item-size">${item.size}</div></div>
            <div class="count-item-input"><input type="number" id="count-input-${idx}" placeholder="Sayı" value="${item.counted || ''}"></div>
        </div>
    `).join('');
}

function submitCountOrder() {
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
    let orders = loadCountOrders();
    const idx = orders.findIndex(o => o.id === currentCountOrder.id);
    if (idx !== -1) orders[idx] = currentCountOrder;
    saveCountOrders(orders);
    addLog(`Sayım emri #${currentCountOrder.id} tamamlandı.`, "count");
    addNotification(`Sayım emri #${currentCountOrder.id} tamamlandı! Admin onayı bekleniyor.`, "success");
    document.getElementById("count-screen").style.display = "none";
    document.getElementById("pos-screen").style.display = "block";
    renderAll();
    showNotificationPanel();
}

function backToPos() {
    document.getElementById("count-screen").style.display = "none";
    document.getElementById("pos-screen").style.display = "block";
    renderAll();
}

function createCountOrder() {
    if (currentUser?.role !== "admin") return;
    const target = document.getElementById("count-target-user").value;
    if (!target) { alert("Kasiyer seçin!"); return; }
    const items = [];
    products.forEach(p => { p.variants.forEach(v => { items.push({ productId: p.id, productName: p.name, size: v.size, theoreticalStock: v.stock, counted: null }); }); });
    const newOrder = { id: Date.now(), createdAt: new Date().toISOString(), createdBy: currentUser.username, targetUser: target, status: "pending", items };
    let orders = loadCountOrders();
    orders.push(newOrder);
    saveCountOrders(orders);
    addLog(`Yeni sayım emri oluşturuldu. Kasiyer: ${target}`, "admin");
    updateCountOrdersList();
    addNotificationToUser(target, `📋 Yeni sayım emri #${newOrder.id} oluşturuldu. Sayım yapın!`, "warning");
    alert("Sayım emri oluşturuldu!");
}

function updateCountOrdersList() {
    if (currentUser?.role !== "admin") return;
    const container = document.getElementById("count-orders-list");
    if (!container) return;
    const orders = loadCountOrders();
    if (!orders.length) { container.innerHTML = "<p>Sayım emri yok</p>"; return; }
    container.innerHTML = "<h4>📋 Sayım Emirleri</h4>" + orders.slice().reverse().map(o => {
        let statusClass = "", statusText = "";
        if (o.status === "pending") { statusClass = "count-status-pending"; statusText = "⏳ Beklemede"; }
        else if (o.status === "completed") { statusClass = "count-status-completed"; statusText = "✅ Tamamlandı"; }
        else if (o.status === "approved") { statusClass = "count-status-approved"; statusText = "✓ Onaylandı"; }
        return `<div class="count-card"><div><strong>#${o.id}</strong><span class="${statusClass}">${statusText}</span></div><div><small>Kasiyer: ${o.targetUser}</small>${o.completedBy ? `<small> | Sayan: ${o.completedBy}</small>` : ''}</div><div><button class="btn-warning" data-id="${o.id}">📊 Detay</button>${o.status === "completed" ? `<button class="btn-success" data-approve="${o.id}">✅ Onayla</button>` : ''}</div></div>`;
    }).join('');
    document.querySelectorAll(".btn-warning[data-id]").forEach(btn => { btn.onclick = () => viewCountOrderDetail(parseInt(btn.dataset.id)); });
    document.querySelectorAll(".btn-success[data-approve]").forEach(btn => { btn.onclick = () => approveCountOrderFromList(parseInt(btn.dataset.approve)); });
}

function viewCountOrderDetail(id) {
    const order = loadCountOrders().find(o => o.id === id);
    if (!order) return;
    selectedCountOrderId = id;
    document.getElementById("count-detail-content").innerHTML = `
        <p>Kasiyer: ${order.targetUser}</p><p>Oluşturan: ${order.createdBy}</p>${order.completedBy ? `<p>Sayım Yapan: ${order.completedBy}</p>` : ''}
        <table class="count-detail-table"><thead><tr><th>Ürün</th><th>Teorik</th><th>Gerçek</th><th>Fark</th></tr></thead>
        <tbody>${order.items.map(item => `<tr><td>${item.productName} (${item.size})</td><td>${item.theoreticalStock}</td><td>${item.counted !== null ? item.counted : 'Sayılmadı'}</td><td class="${item.counted !== null ? (item.counted - item.theoreticalStock < 0 ? 'diff-negative' : 'diff-positive') : ''}">${item.counted !== null ? (item.counted - item.theoreticalStock) : '-'}</td></tr>`).join('')}</tbody>
    </table>
        ${order.status === "completed" ? "<p>Onay bekliyor. Onaylarsanız stoklar güncellenir.</p>" : ""}
    `;
    showModal("count-detail-modal");
}

function approveCountOrderFromList(id) { selectedCountOrderId = id; viewCountOrderDetail(id); }

function approveCountOrder() {
    let orders = loadCountOrders();
    const order = orders.find(o => o.id === selectedCountOrderId);
    if (!order || order.status !== "completed") { closeModal("count-detail-modal"); return; }
    order.items.forEach(item => {
        if (item.counted !== null) {
            const p = products.find(p => p.id === item.productId);
            if (p) { const v = p.variants.find(v => v.size === item.size); if (v) v.stock = item.counted; }
        }
    });
    order.status = "approved";
    order.approvedAt = new Date().toISOString();
    order.approvedBy = currentUser.username;
    const idx = orders.findIndex(o => o.id === selectedCountOrderId);
    if (idx !== -1) orders[idx] = order;
    saveCountOrders(orders);
    addLog(`Sayım emri #${order.id} onaylandı.`, "admin");
    saveProducts();
    updateCountOrdersList();
    updateProductSelects();
    updateProductListDisplay();
    renderAll();
    closeModal("count-detail-modal");
    addNotificationToUser(order.targetUser, `✅ Sayım emri #${order.id} onaylandı! Stoklar güncellendi.`, "success");
    alert("Sayım onaylandı!");
}

function rejectCountOrder() {
    let orders = loadCountOrders();
    const order = orders.find(o => o.id === selectedCountOrderId);
    if (!order || order.status !== "completed") { closeModal("count-detail-modal"); return; }
    order.status = "pending";
    order.items.forEach(item => item.counted = null);
    order.rejectedAt = new Date().toISOString();
    order.rejectedBy = currentUser.username;
    const idx = orders.findIndex(o => o.id === selectedCountOrderId);
    if (idx !== -1) orders[idx] = order;
    saveCountOrders(orders);
    addLog(`Sayım emri #${order.id} reddedildi. Yeniden sayım istendi.`, "admin");
    updateCountOrdersList();
    closeModal("count-detail-modal");
    addNotificationToUser(order.targetUser, `❌ Sayım emri #${order.id} reddedildi. Lütfen tekrar sayım yapın!`, "error");
    alert("Sayım reddedildi, kasiyer yeniden sayacak.");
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
    if (!categories.length) { c.innerHTML = "<p>Kategori yok</p>"; return; }
    c.innerHTML = "<h4>📋 Kategoriler</h4>" + categories.map(cat => `<div class="category-card"><div><span style="font-size:1.5rem">${cat.icon || '📦'}</span> <strong>${cat.name}</strong> <span style="color:#666">(${products.filter(p => p.category === cat.name).length} ürün)</span></div><div><button class="btn-warning" data-edit="${cat.name}">✏️</button> <button class="btn-danger" data-del="${cat.name}">🗑️</button></div></div>`).join('');
    document.querySelectorAll("[data-edit]").forEach(btn => { btn.onclick = () => openEditCategoryModal(btn.dataset.edit); });
    document.querySelectorAll("[data-del]").forEach(btn => { btn.onclick = () => deleteCategory(btn.dataset.del); });
}

function addCategory() {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    const name = document.getElementById("new-category-name").value.trim().toLowerCase();
    const icon = document.getElementById("new-category-icon").value.trim();
    if (!name) { alert("Kategori adı girin!"); return; }
    if (categories.find(c => c.name === name)) { alert("Zaten var!"); return; }
    categories.push({ name, icon: icon || "📦" });
    addLog(`Kategori eklendi: ${name}`);
    document.getElementById("new-category-name").value = "";
    document.getElementById("new-category-icon").value = "";
    saveCategories();
    updateCategoryMenu();
    updateCategorySelects();
    displayCategoryList();
    alert(`"${name}" eklendi!`);
}

function openEditCategoryModal(name) {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    const cat = categories.find(c => c.name === name);
    if (!cat) return;
    editingCategoryName = name;
    document.getElementById("edit-category-name").value = cat.name;
    document.getElementById("edit-category-icon").value = cat.icon || '';
    showModal("edit-category-modal");
}

function saveCategoryEdit() {
    const newName = document.getElementById("edit-category-name").value.trim().toLowerCase();
    const newIcon = document.getElementById("edit-category-icon").value.trim();
    if (!newName) { alert("Gerekli!"); return; }
    if (newName !== editingCategoryName && categories.find(c => c.name === newName)) { alert("Bu isimde kategori var!"); return; }
    const cat = categories.find(c => c.name === editingCategoryName);
    const oldName = editingCategoryName;
    cat.name = newName; cat.icon = newIcon || '📦';
    products.forEach(p => { if (p.category === oldName) p.category = newName; });
    if (currentCategory === oldName) currentCategory = newName;
    addLog(`Kategori düzenlendi: ${oldName} → ${newName}`);
    saveCategories();
    saveProducts();
    updateCategoryMenu();
    updateCategorySelects();
    displayCategoryList();
    renderAll();
    closeModal("edit-category-modal");
    alert("Güncellendi!");
}

async function deleteCategory(name) {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    const pCount = products.filter(p => p.category === name).length;
    if (!confirm(pCount ? `${name} kategorisinde ${pCount} ürün var. TÜMÜ silinecek! Devam?` : `${name} silinsin mi?`)) return;
    products = products.filter(p => p.category !== name);
    categories = categories.filter(c => c.name !== name);
    addLog(`Kategori silindi: ${name} (${pCount} ürün)`);
    if (currentCategory === name && categories.length) currentCategory = categories[0].name;
    saveCategories();
    saveProducts();
    updateCategoryMenu();
    updateCategorySelects();
    displayCategoryList();
    updateProductListDisplay();
    renderAll();
    alert(`"${name}" silindi!`);
}

// ========== URUN ==========
function updateProductListDisplay() {
    if (currentUser?.role !== "admin") return;
    const c = document.getElementById("product-list-container");
    if (!c) return;
    if (!products.length) { c.innerHTML = "<p>Ürün yok</p>"; return; }
    c.innerHTML = "<h4>📋 Ürünler</h4>" + products.map(p => `
        <div class="product-admin-card"><div><strong>${p.name}</strong> <span style="color:#666">(${p.category})</span></div>
        <div><button class="btn-warning" data-edit="${p.id}">✏️</button> <button class="btn-danger" data-del="${p.id}">🗑️</button></div>
        <div style="width:100%; margin-top:10px"><small>Varyantlar:</small> ${p.variants.map(v => `<span class="variant-tag">${v.size} - ${v.price}₺ (${v.stock}) <button class="btn-warning" data-var-edit="${p.id}|${v.id}">✏️</button> <button class="btn-danger" data-var-del="${p.id}|${v.id}">🗑️</button></span>`).join('')} <button class="add-variant" data-pid="${p.id}">+ Varyant</button></div></div>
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
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    const p = products.find(p => p.id === id);
    if (!p) return;
    editingProductId = id;
    document.getElementById("edit-product-name").value = p.name;
    document.getElementById("edit-product-category").value = p.category;
    showModal("edit-product-modal");
}

function saveProductEdit() {
    const newName = document.getElementById("edit-product-name").value.trim();
    const newCat = document.getElementById("edit-product-category").value;
    if (!newName || !newCat) { alert("Doldurun!"); return; }
    const p = products.find(p => p.id === editingProductId);
    if (!p) return;
    addLog(`Ürün düzenlendi: ${p.name} → ${newName}`);
    p.name = newName; p.category = newCat;
    saveProducts();
    updateProductListDisplay();
    updateProductSelects();
    updateCategoryMenu();
    renderAll();
    closeModal("edit-product-modal");
    alert("Güncellendi!");
}

async function deleteProduct(id) {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    if (!confirm("Ürün silinsin mi?")) return;
    const p = products.find(p => p.id === id);
    products = products.filter(p => p.id !== id);
    addLog(`Ürün silindi: ${p.name}`);
    saveProducts();
    updateProductListDisplay();
    updateProductSelects();
    renderAll();
}

// ========== VARYANT ==========
function addVariantToProduct(id) {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    editingVariantProductId = id; editingVariantId = null;
    document.getElementById("modal-title").textContent = `${products.find(p => p.id === id).name} - Yeni Varyant`;
    document.getElementById("variant-size").value = "";
    document.getElementById("variant-price").value = "";
    document.getElementById("variant-stock").value = "";
    showModal("variant-modal");
}

function editVariant(pid, vid) {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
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
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    if (!confirm("Varyant silinsin mi?")) return;
    const p = products.find(p => p.id === pid);
    p.variants = p.variants.filter(v => v.id !== vid);
    if (!p.variants.length) products = products.filter(p => p.id !== pid);
    addLog(`${p.name} varyantı silindi`);
    saveProducts();
    updateProductListDisplay();
    updateProductSelects();
    renderAll();
}

function saveVariant() {
    const size = document.getElementById("variant-size").value.trim();
    const price = parseFloat(document.getElementById("variant-price").value);
    const stock = parseInt(document.getElementById("variant-stock").value);
    if (!size || isNaN(price) || isNaN(stock)) { alert("Tüm alanları doldurun!"); return; }
    if (pendingNewProduct) {
        const newId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
        products.push({ id: newId, name: pendingNewProduct.name, category: pendingNewProduct.category, variants: [{ id: "v" + Date.now(), size, price, stock }] });
        addLog(`Yeni ürün: ${pendingNewProduct.name} (${size})`);
        pendingNewProduct = null;
        document.getElementById("new-product-name").value = "";
        document.getElementById("new-product-category").value = "";
        saveProducts();
        updateProductListDisplay();
    } else if (editingVariantProductId && editingVariantId) {
        const p = products.find(p => p.id === editingVariantProductId);
        const v = p.variants.find(v => v.id === editingVariantId);
        if (v) { v.size = size; v.price = price; v.stock = stock; addLog(`${p.name} varyantı düzenlendi: ${size}`); }
        saveProducts();
        editingVariantProductId = null; editingVariantId = null;
    } else if (editingVariantProductId && !editingVariantId) {
        const p = products.find(p => p.id === editingVariantProductId);
        p.variants.push({ id: "v" + Date.now(), size, price, stock });
        addLog(`${p.name} varyant eklendi: ${size}`);
        saveProducts();
        editingVariantProductId = null;
    }
    closeModal("variant-modal");
    updateProductSelects();
    updateProductListDisplay();
    updateCategoryMenu();
    renderAll();
}

function showAddVariantModal() {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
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
    if (!filtered.length) { list.innerHTML = "<p style='text-align:center;color:#999'>Ürün yok</p>"; return; }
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
    addLog(`${p.name} (${v.size}) sepete eklendi`);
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
    addLog(`${item.name} sepetten çıkarıldı`);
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

function processPayment() {
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const paid = parseFloat(document.getElementById("payment-amount").value);
    const note = document.getElementById("payment-note").value.trim();
    if (!note) { alert("Açıklama girin!"); return; }
    if (isNaN(paid) || paid <= 0) { alert("Geçerli tutar!"); return; }
    if (paid < total) { alert(`Ödeme (${paid}) toplamdan (${total}) az!`); return; }
    const change = paid - total;
    kasa += total;
    toplamCiro += total;
    gunlukCiro += total;
    addLog(`SATIŞ | ${total}₺ | Ödenen: ${paid}₺ | Paraüstü: ${change}₺ | ${note}`, "payment");
    cart.forEach(i => addLog(`   └ ${i.name} (${i.size}) x${i.qty} = ${i.price * i.qty}₺`));
    cart = [];
    saveKasa();
    saveToplamCiro();
    saveGunlukCiro();
    saveProducts();
    closeModal("payment-modal");
    renderAll();
    alert(`Ödeme alındı!\n${change > 0 ? `Paraüstü: ${change}₺\n` : ""}${note}`);
}

function openExpenseModal() {
    document.getElementById("expense-amount").value = "";
    document.getElementById("expense-note").value = "";
    showModal("expense-modal");
}

function processExpense() {
    const amount = parseFloat(document.getElementById("expense-amount").value);
    const note = document.getElementById("expense-note").value.trim();
    if (!note) { alert("Açıklama girin!"); return; }
    if (isNaN(amount) || amount <= 0) { alert("Geçerli tutar!"); return; }
    if (amount > kasa && !confirm(`Kasa ${kasa}₺, gider ${amount}₺. Negatife düşecek. Devam?`)) return;
    kasa -= amount;
    toplamGider += amount;
    gunlukGider += amount;
    addLog(`GİDER | ${amount}₺ | ${note}`, "expense");
    saveKasa();
    saveToplamGider();
    saveGunlukGider();
    closeModal("expense-modal");
    renderAll();
    alert(`Gider kaydedildi!\n${amount}₺\n${note}\nKalan Kasa: ${kasa}₺`);
}

function showDailyReport() {
    const net = gunlukCiro - gunlukGider;
    alert(`📊 GÜNLÜK RAPOR\n━━━━━━━━━━━━━━━━\n📈 Ciro: ${gunlukCiro}₺\n📉 Gider: ${gunlukGider}₺\n${net >= 0 ? "🟢 KAR" : "🔴 ZARAR"}: ${Math.abs(net)}₺\n━━━━━━━━━━━━━━━━\n💰 Kasa: ${kasa}₺\n📈 Toplam Ciro: ${toplamCiro}₺\n📉 Toplam Gider: ${toplamGider}₺`);
}

async function resetKasa() {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    const pass = prompt("Gün Sonu Şifresi:");
    if (pass !== "1234") { alert("Hatalı şifre!"); return; }
    const net = gunlukCiro - gunlukGider;
    if (!confirm(`📊 GÜN SONU\nCiro: ${gunlukCiro}₺ | Gider: ${gunlukGider}₺ | Net: ${net}₺\nKASA, TOPLAM CIRO ve TOPLAM GIDER SIFIRLANACAK!\nDevam?`)) return;
    addLog(`🔐 GÜN SONU | Ciro: +${gunlukCiro}₺ | Gider: -${gunlukGider}₺ | Net: ${net}₺`, "admin");
    kasa = 0;
    toplamCiro = 0;
    toplamGider = 0;
    gunlukCiro = 0;
    gunlukGider = 0;
    saveKasa();
    saveToplamCiro();
    saveToplamGider();
    saveGunlukCiro();
    saveGunlukGider();
    renderAll();
    if (document.getElementById("admin-screen").style.display === "block") updateAdminStats();
    alert("✅ Gün sonu tamamlandı! Tüm değerler sıfırlandı.");
}

// ========== ADMIN ==========
function openAdmin() {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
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
    showNotificationPanel();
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
    container.innerHTML = "<h4>📋 Mevcut Kullanıcılar</h4>" + users.map(user => `
        <div class="user-card"><div class="user-info"><span>👤</span><strong>${user.username}</strong><span class="user-role-${user.role}">${user.role === "admin" ? "👑 Admin" : "👤 Kasiyer"}</span></div>
        <div><button class="btn-warning" data-change="${user.username}">🔑 Şifre Değiştir</button>${user.username !== currentUser.username ? `<button class="btn-danger" data-del="${user.username}">🗑️ Sil</button>` : '<span style="color:#666;">(Bu hesap)</span>'}</div></div>
    `).join('');
    document.querySelectorAll("[data-change]").forEach(btn => { btn.onclick = () => changeUserPassword(btn.dataset.change); });
    document.querySelectorAll("[data-del]").forEach(btn => { btn.onclick = () => deleteUser(btn.dataset.del); });
}

function addUser() {
    if (currentUser?.role !== "admin") return;
    const username = document.getElementById("new-username").value.trim();
    const password = document.getElementById("new-user-password").value;
    const role = document.getElementById("new-user-role").value;
    if (!username) { alert("Kullanıcı adı girin!"); return; }
    if (!password) { alert("Şifre girin!"); return; }
    const users = loadUsers();
    if (users.find(u => u.username === username)) { alert("Bu kullanıcı adı zaten var!"); return; }
    users.push({ username, password, role });
    saveUsers(users);
    addLog(`Yeni kullanıcı eklendi: ${username} (${role})`, "admin");
    updateUserList();
    document.getElementById("new-username").value = "";
    document.getElementById("new-user-password").value = "";
    alert(`✅ ${username} eklendi!`);
}

async function changeUserPassword(username) {
    if (currentUser?.role !== "admin") return;
    const newPass = prompt(`${username} için yeni şifre girin:`);
    if (!newPass) return;
    const users = loadUsers();
    const user = users.find(u => u.username === username);
    if (user) user.password = newPass;
    saveUsers(users);
    addLog(`${username} şifresi değiştirildi`, "admin");
    updateUserList();
    alert(`✅ ${username} şifresi güncellendi!`);
}

async function deleteUser(username) {
    if (currentUser?.role !== "admin") return;
    if (username === currentUser.username) { alert("Kendi hesabınızı silemezsiniz!"); return; }
    if (!confirm(`${username} silinsin mi?`)) return;
    const users = loadUsers();
    saveUsers(users.filter(u => u.username !== username));
    addLog(`Kullanıcı silindi: ${username}`, "admin");
    updateUserList();
    alert(`✅ ${username} silindi!`);
}

async function secureAddStock() {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    const pass = prompt("Stok Şifresi:");
    if (pass !== "1234") { alert("Yetkisiz!"); return; }
    const val = document.getElementById("stock-product").value;
    const amount = parseInt(document.getElementById("stock-amount").value);
    if (!val || !amount || isNaN(amount)) { alert("Ürün ve miktar seçin!"); return; }
    const [id, idx] = val.split("-").map(Number);
    const p = products.find(p => p.id === id);
    const v = p.variants[idx];
    v.stock += amount;
    addLog(`Stok eklendi: ${p.name} (${v.size}) +${amount}`, "stock");
    saveProducts();
    alert("Stok eklendi!");
    renderAll();
    updateProductSelects();
    updateProductListDisplay();
    document.getElementById("stock-amount").value = "";
}

function showLogs() {
    const list = document.getElementById("log-list");
    if (list) list.innerHTML = logs.slice(0, 100).map(log => `<li>${log}</li>`).join('');
}

async function resetToDefault() {
    if (currentUser?.role !== "admin") { alert("Admin yetkisi gerekli!"); return; }
    const pass = prompt("Sıfırlama Şifresi:");
    if (pass !== "1234") { alert("Hatalı şifre!"); return; }
    if (!confirm("⚠️ TÜM VERİLER SİLİNECEK! Emin misiniz?\nÜrünler, kategoriler, kasa, cirolar, loglar HEPSİ silinecek!")) return;
    products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS));
    categories = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
    kasa = 0;
    toplamCiro = 0;
    toplamGider = 0;
    gunlukCiro = 0;
    gunlukGider = 0;
    cart = [];
    currentCategory = "alkol";
    localStorage.removeItem("market_count_orders");
    saveProducts();
    saveCategories();
    saveKasa();
    saveToplamCiro();
    saveToplamGider();
    saveGunlukCiro();
    saveGunlukGider();
    addLog("Sistem varsayılana sıfırlandı", "admin");
    updateCategoryMenu();
    updateCategorySelects();
    displayCategoryList();
    updateProductListDisplay();
    updateProductSelects();
    renderAll();
    if (document.getElementById("admin-screen").style.display === "block") updateCountOrdersList();
    closeAdmin();
    alert("✅ Sıfırlama tamamlandı!");
}

function renderAll() {
    renderProducts();
    renderCart();
    document.getElementById("kasa").textContent = kasa.toFixed(2);
    document.getElementById("today-ciro").textContent = gunlukCiro.toFixed(2);
    document.getElementById("today-gider").textContent = gunlukGider.toFixed(2);
}

// ========== EVENT LISTENERLAR ==========
document.addEventListener("DOMContentLoaded", () => {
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