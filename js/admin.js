// admin.js - Admin Panel İşlemleri

// Sayfa yüklendiğinde
document.addEventListener('DOMContentLoaded', () => {
  // Oturum kontrolü
  const currentUser = Utils.checkAuth();
  if (!currentUser || currentUser.role !== 'admin') {
    window.location.href = 'index.html';
    return;
  }

  // Admin adını göster
  document.getElementById('adminName').textContent = currentUser.fullName;

  // Dashboard verilerini yükle
  loadDashboard();

  // Event listeners
  setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
  // Çıkış butonu
  document.getElementById('logoutBtn').addEventListener('click', Utils.logout);

  // Sidebar navigasyon
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const page = item.dataset.page;
      navigateTo(page);
    });
  });

  // Durum filtresi
  const statusFilter = document.getElementById('statusFilter');
  if (statusFilter) {
    statusFilter.addEventListener('change', loadShipments);
  }
}

// Sayfa navigasyonu
function navigateTo(page) {
  // Tüm nav itemları pasif yap
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });

  // Tüm sayfaları gizle
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
  });

  // Seçili nav item'ı aktif yap
  document.querySelector(`[data-page="${page}"]`).classList.add('active');

  // Seçili sayfayı göster
  document.getElementById(`${page}Page`).classList.add('active');

  // Sayfa başlığını güncelle
  updatePageTitle(page);

  // Sayfa içeriğini yükle
  loadPageContent(page);
}

// Sayfa başlığını güncelle
function updatePageTitle(page) {
  const titles = {
    'dashboard': { title: 'Dashboard', subtitle: 'Genel bakış ve istatistikler' },
    'shipments': { title: 'Gönderiler', subtitle: 'Tüm gönderileri yönetin' },
    'optimization': { title: 'Konteyner Optimizasyonu', subtitle: 'Konteyner doluluk oranını optimize edin' },
    'fleet': { title: 'Filo Yönetimi', subtitle: 'Gemiler ve kamyonlar' },
    'financial': { title: 'Finansal Raporlar', subtitle: 'Gelir, gider ve kar analizi' },
    'inventory': { title: 'Envanter İstatistikleri', subtitle: 'Sıcaklık tiplerine göre gönderi analizi' },
    'reports': { title: 'Kapsamlı Raporlar', subtitle: 'Tüm sistem verilerini görüntüleyin ve dışa aktarın' }
  };

  const pageInfo = titles[page] || { title: page, subtitle: '' };
  document.getElementById('pageTitle').textContent = pageInfo.title;
  document.getElementById('pageSubtitle').textContent = pageInfo.subtitle;
}

// Sayfa içeriğini yükle
function loadPageContent(page) {
  switch(page) {
    case 'dashboard':
      loadDashboard();
      break;
    case 'shipments':
      loadShipments();
      break;
    case 'optimization':
      loadOptimizationPage();
      break;
    case 'fleet':
      loadFleetPage();
      break;
    case 'financial':
      loadFinancialPage();
      break;
    case 'inventory':
      loadInventoryPage();
      break;
    case 'reports':
      loadReportsPage();
      break;
  }
}

// Dashboard verilerini yükle
function loadDashboard() {
  const shipments = StorageManager.getShipments();
  const containers = StorageManager.getActiveContainers();
  const financial = StorageManager.getFinancialData();

  // İstatistikler
  document.getElementById('totalShipments').textContent = shipments.length;
  document.getElementById('activeContainers').textContent = containers.length;
  
  // Ortalama konteyner kullanım oranı
  const avgUtilization = containers.length > 0
    ? Math.round(containers.reduce((sum, c) => sum + (c.utilizationRate || 0), 0) / containers.length)
    : 0;
  const containerChangeEl = document.querySelector('#activeContainers').parentElement.querySelector('.stat-change');
  if (containerChangeEl) {
    containerChangeEl.textContent = `Ortalama %${avgUtilization} dolu`;
  }
  
  if (financial && financial.financialSummary) {
    document.getElementById('totalRevenue').textContent = Utils.formatCurrency(financial.financialSummary.totalRevenue);
    document.getElementById('netProfit').textContent = Utils.formatCurrency(financial.financialSummary.profitAfterTax);
  }

  // Son gönderiler
  loadRecentShipments(shipments);

  // Sıcaklık tipi dağılımı
  loadTemperatureDistribution(shipments);
}

// Son gönderileri yükle
function loadRecentShipments(shipments) {
  const tbody = document.getElementById('recentShipmentsTable');
  tbody.innerHTML = '';

  // En son 5 gönderi
  const recentShipments = shipments
    .sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate))
    .slice(0, 5);

  recentShipments.forEach(shipment => {
    const row = `
      <tr>
        <td><strong>${shipment.id}</strong></td>
        <td>${shipment.customerName}</td>
        <td>${shipment.destination.city}, ${shipment.destination.country}</td>
        <td>${Utils.getStatusBadge(shipment.status)}</td>
      </tr>
    `;
    tbody.innerHTML += row;
  });

  if (recentShipments.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 20px; color: var(--text-secondary);">Henüz gönderi yok</td></tr>';
  }
}

// Sıcaklık tipi dağılımını yükle
function loadTemperatureDistribution(shipments) {
  const cold = shipments.filter(s => s.temperatureType === 'Cold').length;
  const normal = shipments.filter(s => s.temperatureType === 'Normal').length;
  const hot = shipments.filter(s => s.temperatureType === 'Hot').length;
  const total = shipments.length || 1;

  // Yüzdeleri hesapla
  const coldPercent = (cold / total) * 100;
  const normalPercent = (normal / total) * 100;
  const hotPercent = (hot / total) * 100;

  // Bar'ları güncelle
  document.getElementById('coldBar').style.width = `${coldPercent}%`;
  document.getElementById('normalBar').style.width = `${normalPercent}%`;
  document.getElementById('hotBar').style.width = `${hotPercent}%`;

  // Sayıları güncelle
  document.getElementById('coldCount').textContent = `${cold} gönderi (${coldPercent.toFixed(1)}%)`;
  document.getElementById('normalCount').textContent = `${normal} gönderi (${normalPercent.toFixed(1)}%)`;
  document.getElementById('hotCount').textContent = `${hot} gönderi (${hotPercent.toFixed(1)}%)`;
}

// Tüm gönderileri yükle
function loadShipments() {
  const allShipments = StorageManager.getShipments();
  const filter = document.getElementById('statusFilter').value;

  // Filtrele
  const shipments = filter === 'all' 
    ? allShipments 
    : allShipments.filter(s => s.status === filter);

  // En yeniden eskiye sırala
  shipments.sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate));

  const tbody = document.getElementById('shipmentsTableBody');
  tbody.innerHTML = '';

  if (shipments.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; padding: 40px; color: var(--text-secondary);">
          ${filter === 'all' ? 'Henüz gönderi yok.' : 'Bu durumda gönderi bulunamadı.'}
        </td>
      </tr>
    `;
    return;
  }

  shipments.forEach(shipment => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>${shipment.id}</strong></td>
      <td>${shipment.customerName}</td>
      <td>
        ${shipment.productName}<br>
        <small style="color: var(--text-secondary);">${shipment.weight} kg</small>
      </td>
      <td>${Utils.getTempBadge(shipment.temperatureType)}</td>
      <td>
        ${shipment.destination.city}<br>
        <small style="color: var(--text-secondary);">${shipment.destination.country}</small>
      </td>
      <td>${Utils.formatWeight(shipment.weight)}</td>
      <td><strong>${Utils.formatCurrency(shipment.totalPrice)}</strong></td>
      <td>
        <select class="status-select" onchange="updateShipmentStatus('${shipment.id}', this.value)">
          <option value="Pending" ${shipment.status === 'Pending' ? 'selected' : ''}>Bekliyor</option>
          <option value="Ready" ${shipment.status === 'Ready' ? 'selected' : ''}>Hazır</option>
          <option value="In Transit" ${shipment.status === 'In Transit' ? 'selected' : ''}>Yolda</option>
          <option value="Delivered" ${shipment.status === 'Delivered' ? 'selected' : ''}>Teslim Edildi</option>
        </select>
      </td>
      <td>
        <button class="btn btn-sm btn-secondary action-btn" onclick="viewShipmentDetails('${shipment.id}')">
          👁️ Detay
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

// Gönderi durumunu güncelle
function updateShipmentStatus(id, newStatus) {
  const success = StorageManager.updateShipment(id, { status: newStatus });
  
  if (success) {
    alert(`✅ Gönderi durumu güncellendi: ${newStatus}`);
    loadShipments();
    loadDashboard(); // Dashboard'u da güncelle
  } else {
    alert('❌ Durum güncellenemedi!');
  }
}

// Gönderi detaylarını görüntüle
function viewShipmentDetails(id) {
  const shipments = StorageManager.getShipments();
  const shipment = shipments.find(s => s.id === id);

  if (!shipment) {
    alert('Gönderi bulunamadı!');
    return;
  }

  const details = `
📦 GÖNDERİ DETAYLARI

Sipariş No: ${shipment.id}
Müşteri: ${shipment.customerName}
Email: ${shipment.customerEmail}

Ürün: ${shipment.productName}
Sıcaklık Tipi: ${shipment.temperatureType}
Ağırlık: ${shipment.weight} kg

Varış: ${shipment.destination.city}, ${shipment.destination.country}
Mesafe: ${shipment.distance} km
Konteyner: ${shipment.containerSize}

Fiyat/km: ${shipment.pricePerKm}₺
Toplam Fiyat: ${shipment.totalPrice}₺
Tahmini Teslimat: ${shipment.estimatedDeliveryDays} gün

Durum: ${shipment.status}
Oluşturma Tarihi: ${Utils.formatDate(shipment.createdDate)}
  `;

  alert(details);
}

// ===== OPTİMİZASYON FONKSİYONLARI =====

// Optimizasyon sayfasını yükle
function loadOptimizationPage() {
  // Bekleyen gönderileri yükle
  loadPendingShipments();

  // Konteyner istatistiklerini yükle
  const stats = ContainerOptimization.getOptimizationStats();
  
  // İstatistikleri güncelle
  document.getElementById('totalContainersOpt').textContent = stats.totalContainers;
  document.getElementById('avgUtilizationOpt').textContent = `${stats.averageUtilization}%`;
  document.getElementById('readyContainersOpt').textContent = stats.readyContainers;

  // Konteyner listesini yükle
  loadContainersTable();
}

// Bekleyen gönderileri yükle
function loadPendingShipments() {
  const shipments = StorageManager.getShipments();
  const pendingShipments = shipments.filter(s => s.status === 'Pending' && !s.containerId);

  // Tip bazlı sayılar
  const cold = pendingShipments.filter(s => s.temperatureType === 'Cold').length;
  const normal = pendingShipments.filter(s => s.temperatureType === 'Normal').length;
  const hot = pendingShipments.filter(s => s.temperatureType === 'Hot').length;

  document.getElementById('pendingCold').textContent = cold;
  document.getElementById('pendingNormal').textContent = normal;
  document.getElementById('pendingHot').textContent = hot;

  // Tablo
  const tbody = document.getElementById('pendingShipmentsTable');
  tbody.innerHTML = '';

  if (pendingShipments.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-secondary);">
          ✅ Bekleyen gönderi yok! Tüm gönderiler konteynerlere atanmış.
        </td>
      </tr>
    `;
    return;
  }

  // En yeniden eskiye sırala
  pendingShipments.sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate));

  pendingShipments.forEach(shipment => {
    const row = `
      <tr>
        <td><strong>${shipment.id}</strong></td>
        <td>${shipment.productName}</td>
        <td>${Utils.getTempBadge(shipment.temperatureType)}</td>
        <td>${Utils.formatWeight(shipment.weight)}</td>
        <td>${shipment.destination.city}, ${shipment.destination.country}</td>
      </tr>
    `;
    tbody.innerHTML += row;
  });
}

// Konteyner tablosunu yükle
function loadContainersTable() {
  const containers = StorageManager.getActiveContainers();
  const tbody = document.getElementById('containersTableBody');
  tbody.innerHTML = '';

  if (containers.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 40px; color: var(--text-secondary);">
          Henüz konteyner oluşturulmamış. Optimizasyonu çalıştırın!
        </td>
      </tr>
    `;
    return;
  }

  // En yeniden eskiye sırala
  containers.sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate));

  containers.forEach(container => {
    const statusBadge = container.status === 'Ready' 
      ? '<span class="badge badge-success">Hazır</span>'
      : container.status === 'In Transit'
      ? '<span class="badge badge-warning">Yolda</span>'
      : '<span class="badge badge-pending">Bekliyor</span>';

    const row = `
      <tr>
        <td><strong>${container.id}</strong></td>
        <td>${Utils.getTempBadge(container.temperatureType)}</td>
        <td>${Utils.getContainerBadge(container.size)}</td>
        <td>${Utils.formatWeight(container.currentLoad)} / ${Utils.formatWeight(container.capacity)}</td>
        <td>
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="flex: 1; height: 20px; background: var(--gray-200); border-radius: 10px; overflow: hidden;">
              <div style="width: ${container.utilizationRate}%; height: 100%; background: linear-gradient(90deg, var(--primary-color), var(--secondary-color));"></div>
            </div>
            <strong>${container.utilizationRate}%</strong>
          </div>
        </td>
        <td>${container.shipments ? container.shipments.length : 0} gönderi</td>
        <td>${statusBadge}</td>
      </tr>
    `;
    tbody.innerHTML += row;
  });
}

// Optimizasyonu çalıştır
function runOptimization() {
  const btn = document.getElementById('optimizeBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Optimizasyon çalışıyor...';

  // Kısa bir gecikme (animasyon için)
  setTimeout(() => {
    const result = ContainerOptimization.optimizeContainers();
    
    btn.disabled = false;
    btn.innerHTML = '🚚 Optimizasyonu Çalıştır';

    if (!result.success) {
      alert(`⚠️ ${result.message}`);
      return;
    }

    // Sonuçları göster
    displayOptimizationResults(result.results);

    // Tabloyu güncelle
    loadOptimizationPage();

    // Dashboard'u güncelle
    loadDashboard();

    alert('✅ Optimizasyon başarıyla tamamlandı!');
  }, 500);
}

// Optimizasyon sonuçlarını göster
function displayOptimizationResults(results) {
  const resultsDiv = document.getElementById('optimizationResults');
  
  const coldResult = results.Cold;
  const normalResult = results.Normal;
  const hotResult = results.Hot;

  const totalContainers = coldResult.containers.length + normalResult.containers.length + hotResult.containers.length;
  const totalShipments = coldResult.totalShipments + normalResult.totalShipments + hotResult.totalShipments;

  if (totalContainers === 0) {
    resultsDiv.style.display = 'none';
    return;
  }

  resultsDiv.innerHTML = `
    <div class="alert alert-success">
      ✅ <strong>Optimizasyon Tamamlandı!</strong><br>
      ${totalShipments} gönderi ${totalContainers} konteynere başarıyla yerleştirildi.
    </div>

    <div class="grid grid-3" style="margin-top: 20px;">
      ${createTypeResultCard('Cold', coldResult, '❄️')}
      ${createTypeResultCard('Normal', normalResult, '📦')}
      ${createTypeResultCard('Hot', hotResult, '🌡️')}
    </div>
  `;

  resultsDiv.style.display = 'block';
}

// Tip bazlı sonuç kartı oluştur
function createTypeResultCard(type, result, icon) {
  if (result.containers.length === 0) {
    return `
      <div class="card" style="text-align: center; padding: 20px;">
        <div style="font-size: 2rem; margin-bottom: 10px;">${icon}</div>
        <h4>${type}</h4>
        <p style="color: var(--text-secondary);">Gönderi yok</p>
      </div>
    `;
  }

  return `
    <div class="card">
      <div style="text-align: center; margin-bottom: 15px;">
        <div style="font-size: 2rem; margin-bottom: 10px;">${icon}</div>
        <h4>${type}</h4>
      </div>
      <div style="display: flex; flex-direction: column; gap: 10px;">
        <div style="display: flex; justify-content: space-between;">
          <span>Konteyner:</span>
          <strong>${result.containers.length}</strong>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span>Gönderi:</span>
          <strong>${result.totalShipments}</strong>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span>Toplam Ağırlık:</span>
          <strong>${Utils.formatWeight(result.totalWeight)}</strong>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span>Ort. Doluluk:</span>
          <strong style="color: var(--success-color);">${result.averageUtilization}%</strong>
        </div>
      </div>
    </div>
  `;
}

// ===== FİLO YÖNETİMİ FONKSİYONLARI =====

let selectedVehicle = null;

// Filo sayfasını yükle
function loadFleetPage() {
  const fleetData = StorageManager.getFleetData();
  
  if (!fleetData) {
    console.error('Fleet data not found!');
    return;
  }

  // İstatistikler
  document.getElementById('totalShips').textContent = fleetData.ships.length;
  document.getElementById('totalTrucks').textContent = fleetData.trucks.length;
  
  const activeTrips = fleetData.trips ? fleetData.trips.filter(t => t.status === 'In Progress').length : 0;
  document.getElementById('activeTrips').textContent = activeTrips;

  // Toplam maliyet hesapla (sadece tamamlanmış seferler)
  const trips = fleetData.trips || [];
  const totalCost = trips.reduce((sum, trip) => sum + (trip.tripExpense || 0), 0);
  document.getElementById('totalFleetCost').textContent = Utils.formatCurrency(totalCost);

  // Gemileri yükle
  loadShips(fleetData.ships);

  // Kamyonları yükle
  loadTrucks(fleetData.trucks);
}

// Gemileri yükle
function loadShips(ships) {
  const tbody = document.getElementById('shipsTableBody');
  tbody.innerHTML = '';

  ships.forEach(ship => {
    const statusBadge = ship.status === 'Available' 
      ? '<span class="badge badge-success">Müsait</span>'
      : ship.status === 'Loading'
      ? '<span class="badge badge-info">Yükleniyor</span>'
      : '<span class="badge badge-warning">Yolda</span>';

    const actionBtn = ship.status === 'Available' || ship.status === 'Loading'
      ? `<button class="btn btn-sm btn-primary action-btn" onclick="openAssignModal('${ship.id}', 'ship')">
           📦 Konteyner Ata
         </button>`
      : `<button class="btn btn-sm btn-secondary action-btn" disabled>Yolda</button>`;

    const startTripBtn = ship.status === 'Loading'
      ? `<button class="btn btn-sm btn-success action-btn" onclick="startTrip('${ship.id}', 'ship')" style="margin-top: 5px;">
           🚀 Seferi Başlat
         </button>`
      : '';

    const row = `
      <tr>
        <td><strong>${ship.id}</strong></td>
        <td>${ship.name}</td>
        <td>${Utils.formatWeight(ship.capacity)}</td>
        <td>${ship.fuelCostPerKm}₺/km</td>
        <td>${Utils.formatCurrency(ship.crewCost)}</td>
        <td>${Utils.formatCurrency(ship.maintenance)}</td>
        <td>${statusBadge}</td>
        <td>${ship.currentLoad ? Utils.formatWeight(ship.currentLoad) : '-'}</td>
        <td>
          ${actionBtn}
          ${startTripBtn}
        </td>
      </tr>
    `;
    tbody.innerHTML += row;
  });
}

// Kamyonları yükle
function loadTrucks(trucks) {
  const tbody = document.getElementById('trucksTableBody');
  tbody.innerHTML = '';

  trucks.forEach(truck => {
    const statusBadge = truck.status === 'Available' 
      ? '<span class="badge badge-success">Müsait</span>'
      : truck.status === 'Loading'
      ? '<span class="badge badge-info">Yükleniyor</span>'
      : '<span class="badge badge-warning">Yolda</span>';

    const actionBtn = truck.status === 'Available' || truck.status === 'Loading'
      ? `<button class="btn btn-sm btn-primary action-btn" onclick="openAssignModal('${truck.id}', 'truck')">
           📦 Konteyner Ata
         </button>`
      : `<button class="btn btn-sm btn-secondary action-btn" disabled>Yolda</button>`;

    const startTripBtn = truck.status === 'Loading'
      ? `<button class="btn btn-sm btn-success action-btn" onclick="startTrip('${truck.id}', 'truck')" style="margin-top: 5px;">
           🚀 Seferi Başlat
         </button>`
      : '';

    const row = `
      <tr>
        <td><strong>${truck.id}</strong></td>
        <td>${truck.name}</td>
        <td>${Utils.formatWeight(truck.capacity)}</td>
        <td>${truck.fuelCostPerKm}₺/km</td>
        <td>${Utils.formatCurrency(truck.driverCost)}</td>
        <td>${Utils.formatCurrency(truck.maintenance)}</td>
        <td>${statusBadge}</td>
        <td>${truck.currentLoad ? Utils.formatWeight(truck.currentLoad) : '-'}</td>
        <td>
          ${actionBtn}
          ${startTripBtn}
        </td>
      </tr>
    `;
    tbody.innerHTML += row;
  });
}

// Atama modalını aç - Artık hem gemi hem kamyon seçimi yapılacak
function openAssignModal(vehicleId, vehicleType) {
  // Tüm Ready durumundaki konteynerleri getir
  const allContainers = StorageManager.getActiveContainers()
    .filter(c => c.status === 'Ready');

  // DOM elementlerini al
  const containerSelect = document.getElementById('containerSelect');
  const shipSelect = document.getElementById('shipSelect');
  const truckSelect = document.getElementById('truckSelect');
  const distanceInput = document.getElementById('tripDistance');

  // Müsait gemileri getir
  const fleetData = StorageManager.getFleetData();
  const availableShips = fleetData.ships.filter(s => s.status === 'Available' || s.status === 'Loading');
  shipSelect.innerHTML = '<option value="">Gemi seçiniz...</option>';
  availableShips.forEach(ship => {
    const option = document.createElement('option');
    option.value = ship.id;
    const loadInfo = ship.currentLoad ? ` (${Utils.formatWeight(ship.currentLoad)} / ${Utils.formatWeight(ship.capacity)})` : '';
    option.textContent = `${ship.id} - ${ship.name}${loadInfo}`;
    shipSelect.appendChild(option);
  });

  // Müsait kamyonları getir
  const availableTrucks = fleetData.trucks.filter(t => t.status === 'Available' || t.status === 'Loading');
  truckSelect.innerHTML = '<option value="">Kamyon seçiniz...</option>';
  availableTrucks.forEach(truck => {
    const option = document.createElement('option');
    option.value = truck.id;
    const loadInfo = truck.currentLoad ? ` (${Utils.formatWeight(truck.currentLoad)} / ${Utils.formatWeight(truck.capacity)})` : '';
    option.textContent = `${truck.id} - ${truck.name}${loadInfo}`;
    truckSelect.appendChild(option);
  });

  // İlk konteyner listesini doldur
  containerSelect.innerHTML = '<option value="">Konteyner seçiniz...</option>';
  if (allContainers.length === 0) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'Uygun konteyner bulunamadı';
    option.disabled = true;
    containerSelect.appendChild(option);
  } else {
    allContainers.forEach(container => {
      const option = document.createElement('option');
      option.value = container.id;
      const distanceInfo = container.distance ? Utils.formatDistance(container.distance) : 'Mesafe yok';
      const destinationInfo = container.destinationCountry || 'Ülke yok';
      option.textContent = `${container.id} - ${container.containerType} (${Utils.formatWeight(container.currentLoad)} / ${Utils.formatWeight(container.capacity)} - ${container.utilizationRate}%) | ${destinationInfo} | ${distanceInfo}`;
      containerSelect.appendChild(option);
    });
  }

  // Gemi ve kamyon seçildiğinde konteyner listesini filtrele
  function filterContainersByVehicles() {
    const selectedShipId = shipSelect.value;
    const selectedTruckId = truckSelect.value;
    
    let shipCountry = null;
    let truckCountry = null;
    
    // Gemi ülkesini bul
    if (selectedShipId) {
      const ship = fleetData.ships.find(s => s.id === selectedShipId);
      if (ship && ship.assignedContainers && ship.assignedContainers.length > 0) {
        const shipContainers = StorageManager.getActiveContainers()
          .filter(c => ship.assignedContainers.includes(c.id));
        const countries = new Set(shipContainers
          .map(c => c.destinationCountry)
          .filter(country => country));
        if (countries.size === 1) {
          shipCountry = [...countries][0];
        }
      }
    }
    
    // Kamyon ülkesini bul
    if (selectedTruckId) {
      const truck = fleetData.trucks.find(t => t.id === selectedTruckId);
      if (truck && truck.assignedContainers && truck.assignedContainers.length > 0) {
        const truckContainers = StorageManager.getActiveContainers()
          .filter(c => truck.assignedContainers.includes(c.id));
        const countries = new Set(truckContainers
          .map(c => c.destinationCountry)
          .filter(country => country));
        if (countries.size === 1) {
          truckCountry = [...countries][0];
        }
      }
    }
    
    // Hedef ülkeyi belirle
    const targetCountry = shipCountry || truckCountry;
    
    // Konteynerleri filtrele
    let filteredContainers = allContainers;
    if (targetCountry) {
      filteredContainers = allContainers.filter(c => c.destinationCountry === targetCountry);
    }
    
    // Konteyner listesini güncelle
    containerSelect.innerHTML = '<option value="">Konteyner seçiniz...</option>';
    if (filteredContainers.length === 0) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = targetCountry ? `${targetCountry} ülkesine giden konteyner bulunamadı` : 'Uygun konteyner bulunamadı';
      option.disabled = true;
      containerSelect.appendChild(option);
    } else {
      filteredContainers.forEach(container => {
        const option = document.createElement('option');
        option.value = container.id;
        const distanceInfo = container.distance ? Utils.formatDistance(container.distance) : 'Mesafe yok';
        const destinationInfo = container.destinationCountry || 'Ülke yok';
        option.textContent = `${container.id} - ${container.containerType} (${Utils.formatWeight(container.currentLoad)} / ${Utils.formatWeight(container.capacity)} - ${container.utilizationRate}%) | ${destinationInfo} | ${distanceInfo}`;
        containerSelect.appendChild(option);
      });
    }
    
    // Eğer seçili konteyner filtrelenmişse, seçimi temizle
    const currentSelection = containerSelect.value;
    if (currentSelection && !filteredContainers.find(c => c.id === currentSelection)) {
      containerSelect.value = '';
      document.getElementById('selectedContainerInfo').style.display = 'none';
      distanceInput.value = '';
    }
  }

  // Gemi ve kamyon seçildiğinde filtreleme yap
  shipSelect.onchange = function() {
    filterContainersByVehicles();
    // Eğer hem gemi hem kamyon seçilmişse ve farklı ülkelere gidiyorsa uyar
    if (shipSelect.value && truckSelect.value) {
      const ship = fleetData.ships.find(s => s.id === shipSelect.value);
      const truck = fleetData.trucks.find(t => t.id === truckSelect.value);
      if (ship && truck) {
        let shipCountry = null;
        let truckCountry = null;
        if (ship.assignedContainers && ship.assignedContainers.length > 0) {
          const shipContainers = StorageManager.getActiveContainers()
            .filter(c => ship.assignedContainers.includes(c.id));
          const countries = new Set(shipContainers.map(c => c.destinationCountry).filter(c => c));
          if (countries.size === 1) shipCountry = [...countries][0];
        }
        if (truck.assignedContainers && truck.assignedContainers.length > 0) {
          const truckContainers = StorageManager.getActiveContainers()
            .filter(c => truck.assignedContainers.includes(c.id));
          const countries = new Set(truckContainers.map(c => c.destinationCountry).filter(c => c));
          if (countries.size === 1) truckCountry = [...countries][0];
        }
        if (shipCountry && truckCountry && shipCountry !== truckCountry) {
          alert(`UYARI: Seçilen gemi ${shipCountry} ülkesine, kamyon ise ${truckCountry} ülkesine giden konteynerler için hazırlanmış. Lütfen aynı ülkeye giden gemi ve kamyon seçin.`);
        }
      }
    }
  };
  
  truckSelect.onchange = function() {
    filterContainersByVehicles();
    // Eğer hem gemi hem kamyon seçilmişse ve farklı ülkelere gidiyorsa uyar
    if (shipSelect.value && truckSelect.value) {
      const ship = fleetData.ships.find(s => s.id === shipSelect.value);
      const truck = fleetData.trucks.find(t => t.id === truckSelect.value);
      if (ship && truck) {
        let shipCountry = null;
        let truckCountry = null;
        if (ship.assignedContainers && ship.assignedContainers.length > 0) {
          const shipContainers = StorageManager.getActiveContainers()
            .filter(c => ship.assignedContainers.includes(c.id));
          const countries = new Set(shipContainers.map(c => c.destinationCountry).filter(c => c));
          if (countries.size === 1) shipCountry = [...countries][0];
        }
        if (truck.assignedContainers && truck.assignedContainers.length > 0) {
          const truckContainers = StorageManager.getActiveContainers()
            .filter(c => truck.assignedContainers.includes(c.id));
          const countries = new Set(truckContainers.map(c => c.destinationCountry).filter(c => c));
          if (countries.size === 1) truckCountry = [...countries][0];
        }
        if (shipCountry && truckCountry && shipCountry !== truckCountry) {
          alert(`UYARI: Seçilen gemi ${shipCountry} ülkesine, kamyon ise ${truckCountry} ülkesine giden konteynerler için hazırlanmış. Lütfen aynı ülkeye giden gemi ve kamyon seçin.`);
        }
      }
    }
  };

  // Mesafe input'unu temizle
  distanceInput.value = '';
  distanceInput.setAttribute('readonly', 'readonly');
  document.getElementById('selectedContainerInfo').style.display = 'none';

  // Konteyner seçildiğinde bilgi göster ve mesafe hesapla
  containerSelect.onchange = function() {
    const containerId = this.value;
    if (containerId) {
      const container = allContainers.find(c => c.id === containerId);
      if (!container) return;
      
      const infoDiv = document.getElementById('selectedContainerInfo');
      
      let totalDistance = container.distance || 0;
      if (!totalDistance && container.destinationCountry) {
        totalDistance = StorageManager.getDistance(container.destinationCountry) || 0;
      }
      
      const shipDistance = totalDistance > 0 ? Math.round(totalDistance * 0.7) : 0;
      const truckDistance = totalDistance > 0 ? Math.round(totalDistance * 0.3) : 0;
      
      const distanceText = totalDistance > 0 ? Utils.formatDistance(totalDistance) : '-';
      const countryText = container.destinationCountry || '-';
      
      infoDiv.innerHTML = `
        <strong>${container.containerType}</strong><br>
        Yük: ${Utils.formatWeight(container.currentLoad)} / ${Utils.formatWeight(container.capacity)}<br>
        Doluluk: ${container.utilizationRate}%<br>
        Gönderi Sayısı: ${container.shipments.length}<br>
        Hedef Ülke: ${countryText}<br>
        <strong>Toplam Mesafe: ${distanceText}</strong><br>
        Gemi Mesafesi (%70): ${Utils.formatDistance(shipDistance)}<br>
        Kamyon Mesafesi (%30): ${Utils.formatDistance(truckDistance)}
      `;
      infoDiv.style.display = 'block';

      if (totalDistance > 0) {
        distanceInput.value = totalDistance;
      }
    } else {
      document.getElementById('selectedContainerInfo').style.display = 'none';
      distanceInput.value = '';
    }
  };

  document.getElementById('assignModal').style.display = 'flex';
}

// Modal kapat
function closeAssignModal() {
  document.getElementById('assignModal').style.display = 'none';
  document.getElementById('containerSelect').value = '';
  document.getElementById('shipSelect').value = '';
  document.getElementById('truckSelect').value = '';
  document.getElementById('tripDistance').value = '';
  document.getElementById('selectedContainerInfo').style.display = 'none';
  selectedVehicle = null;
}

// Atamayı onayla - Hem gemi hem kamyon zorunlu
function confirmAssignment() {
  const containerId = document.getElementById('containerSelect').value;
  const shipId = document.getElementById('shipSelect').value;
  const truckId = document.getElementById('truckSelect').value;
  const distanceInput = document.getElementById('tripDistance');
  const manualDistance = parseFloat(distanceInput.value);

  // Validasyonlar
  if (!containerId) {
    alert('Lütfen bir konteyner seçin!');
    return;
  }

  if (!shipId) {
    alert('Lütfen bir gemi seçin! Her konteyner hem gemiye hem kamyona atanmalıdır.');
    return;
  }

  if (!truckId) {
    alert('Lütfen bir kamyon seçin! Her konteyner hem gemiye hem kamyona atanmalıdır.');
    return;
  }

  // Konteyner ve araç bilgilerini al
  const container = StorageManager.getActiveContainers().find(c => c.id === containerId);
  const fleetData = StorageManager.getFleetData();
  const ship = fleetData.ships.find(s => s.id === shipId);
  const truck = fleetData.trucks.find(t => t.id === truckId);

  if (!container) {
    alert('Seçilen konteyner bulunamadı!');
    return;
  }

  if (!ship) {
    alert('Seçilen gemi bulunamadı!');
    return;
  }

  if (!truck) {
    alert('Seçilen kamyon bulunamadı!');
    return;
  }

  // Ülke kontrolü: Hem gemi hem kamyon aynı ülkeye giden konteynerler için kullanılmalı
  // Gemi ülke kontrolü
  let shipCountry = null;
  if (ship.assignedContainers && ship.assignedContainers.length > 0) {
    const shipAssignedContainers = StorageManager.getActiveContainers()
      .filter(c => ship.assignedContainers.includes(c.id));
    
    if (shipAssignedContainers.length > 0) {
      const countries = new Set(shipAssignedContainers
        .map(c => c.destinationCountry)
        .filter(country => country));
      
      if (countries.size === 1) {
        shipCountry = [...countries][0];
      }
    }
  }

  // Kamyon ülke kontrolü
  let truckCountry = null;
  if (truck.assignedContainers && truck.assignedContainers.length > 0) {
    const truckAssignedContainers = StorageManager.getActiveContainers()
      .filter(c => truck.assignedContainers.includes(c.id));
    
    if (truckAssignedContainers.length > 0) {
      const countries = new Set(truckAssignedContainers
        .map(c => c.destinationCountry)
        .filter(country => country));
      
      if (countries.size === 1) {
        truckCountry = [...countries][0];
      }
    }
  }

  // Ülke uyumluluk kontrolü
  if (shipCountry && container.destinationCountry !== shipCountry) {
    alert(`Bu gemi ${shipCountry} ülkesine giden konteynerler için hazırlanmış. Lütfen aynı ülkeye giden bir konteyner seçin.`);
    return;
  }

  if (truckCountry && container.destinationCountry !== truckCountry) {
    alert(`Bu kamyon ${truckCountry} ülkesine giden konteynerler için hazırlanmış. Lütfen aynı ülkeye giden bir konteyner seçin.`);
    return;
  }

  // Eğer hem gemi hem kamyon farklı ülkelere gidiyorsa uyar
  if (shipCountry && truckCountry && shipCountry !== truckCountry) {
    alert(`Seçilen gemi ${shipCountry} ülkesine, kamyon ise ${truckCountry} ülkesine giden konteynerler için hazırlanmış. Lütfen aynı ülkeye giden gemi ve kamyon seçin.`);
    return;
  }

  // Eğer gemi veya kamyon bir ülkeye gidiyorsa, konteyner de aynı ülkeye gitmeli
  const targetCountry = shipCountry || truckCountry || container.destinationCountry;
  if (targetCountry && container.destinationCountry && container.destinationCountry !== targetCountry) {
    alert(`Seçilen araçlar ${targetCountry} ülkesine giden konteynerler için hazırlanmış. Lütfen aynı ülkeye giden bir konteyner seçin.`);
    return;
  }

  // Mesafe hesaplama: Ülkeye göre toplam mesafe hesapla
  let totalDistance = container.distance || 0;
  
  if (container.destinationCountry) {
    const countryDistance = StorageManager.getDistance(container.destinationCountry);
    if (countryDistance > 0) {
      totalDistance = countryDistance;
    }
  }
  
  if (!totalDistance || totalDistance <= 0) {
    if (!manualDistance || manualDistance <= 0) {
      alert('Konteyner için geçerli bir mesafe bulunamadı. Lütfen manuel olarak girin.');
      return;
    }
    totalDistance = manualDistance;
  }
  
  // Mesafe paylaştır: Gemi %70, Kamyon %30
  const shipDistance = Math.round(totalDistance * 0.7);
  const truckDistance = Math.round(totalDistance * 0.3);

  // Kapasite kontrolü - Gemi
  const shipCurrentLoad = ship.currentLoad || 0;
  if (shipCurrentLoad + container.currentLoad > ship.capacity) {
    alert(`Gemi kapasitesi yetersiz!\n\nGemi Kapasitesi: ${ship.capacity} kg\nMevcut Yük: ${shipCurrentLoad} kg\nEklenecek: ${container.currentLoad} kg\nToplam: ${shipCurrentLoad + container.currentLoad} kg`);
    return;
  }

  // Kapasite kontrolü - Kamyon
  const truckCurrentLoad = truck.currentLoad || 0;
  if (truckCurrentLoad + container.currentLoad > truck.capacity) {
    alert(`Kamyon kapasitesi yetersiz!\n\nKamyon Kapasitesi: ${truck.capacity} kg\nMevcut Yük: ${truckCurrentLoad} kg\nEklenecek: ${container.currentLoad} kg\nToplam: ${truckCurrentLoad + container.currentLoad} kg`);
    return;
  }

  // Konteyneri hem gemiye hem kamyona ata
  const assignedVehicles = container.assignedVehicles || (container.assignedVehicle ? [container.assignedVehicle] : []);
  
  if (!assignedVehicles.includes(shipId)) {
    assignedVehicles.push(shipId);
  }
  if (!assignedVehicles.includes(truckId)) {
    assignedVehicles.push(truckId);
  }
  
  StorageManager.updateContainer(containerId, {
    assignedVehicles: assignedVehicles,
    assignedVehicle: shipId, // İlk araç olarak gemi
    status: 'Loading'
  });

  // Gemi durumunu güncelle
  const shipIndex = fleetData.ships.findIndex(s => s.id === shipId);
  fleetData.ships[shipIndex].status = 'Loading';
  fleetData.ships[shipIndex].currentLoad = shipCurrentLoad + container.currentLoad;
  if (!fleetData.ships[shipIndex].assignedContainers) {
    fleetData.ships[shipIndex].assignedContainers = [];
  }
  if (!fleetData.ships[shipIndex].assignedContainers.includes(containerId)) {
    fleetData.ships[shipIndex].assignedContainers.push(containerId);
  }
  fleetData.ships[shipIndex].pendingDistance = shipDistance;

  // Kamyon durumunu güncelle
  const truckIndex = fleetData.trucks.findIndex(t => t.id === truckId);
  fleetData.trucks[truckIndex].status = 'Loading';
  fleetData.trucks[truckIndex].currentLoad = truckCurrentLoad + container.currentLoad;
  if (!fleetData.trucks[truckIndex].assignedContainers) {
    fleetData.trucks[truckIndex].assignedContainers = [];
  }
  if (!fleetData.trucks[truckIndex].assignedContainers.includes(containerId)) {
    fleetData.trucks[truckIndex].assignedContainers.push(containerId);
  }
  fleetData.trucks[truckIndex].pendingDistance = truckDistance;

  // Fleet data'yı güncelle
  StorageManager.updateFleetData(fleetData);

  alert(`✅ Konteyner hem gemiye hem kamyona yüklendi!\n\nKonteyner: ${containerId}\nGemi: ${ship.name} (${Utils.formatDistance(shipDistance)} - %70)\nKamyon: ${truck.name} (${Utils.formatDistance(truckDistance)} - %30)\n\nToplam Mesafe: ${Utils.formatDistance(totalDistance)} km`);

  closeAssignModal();
  loadFleetPage();
}

// Seferi başlat
function startTrip(vehicleId, vehicleType) {
  const fleetData = StorageManager.getFleetData();
  const vehicles = [...fleetData.ships, ...fleetData.trucks];
  const vehicle = vehicles.find(v => v.id === vehicleId);

  if (!vehicle.assignedContainers || vehicle.assignedContainers.length === 0) {
    alert('Bu araca henüz konteyner yüklenmemiş!');
    return;
  }

  const distance = vehicle.pendingDistance || 0;
  if (distance <= 0) {
    alert('Mesafe bilgisi bulunamadı!');
    return;
  }

  // Sefer maliyeti hesapla
  const fuelCost = vehicle.fuelCostPerKm * distance;
  const crewOrDriverCost = vehicleType === 'ship' ? vehicle.crewCost : vehicle.driverCost;
  const tripExpense = fuelCost + crewOrDriverCost + vehicle.maintenance;

  // Konteyner durumlarını güncelle
  vehicle.assignedContainers.forEach(containerId => {
    const container = StorageManager.getActiveContainers().find(c => c.id === containerId);
    
    StorageManager.updateContainer(containerId, {
      status: 'In Transit'
    });

    // Konteyner içindeki gönderileri güncelle
    if (container && container.shipments && container.shipments.length > 0) {
      container.shipments.forEach(shipmentId => {
        StorageManager.updateShipment(shipmentId, {
          status: 'In Transit'
        });
      });
    }
  });

  // Araç durumunu güncelle
  const vehicleIndex = vehicleType === 'ship' 
    ? fleetData.ships.findIndex(s => s.id === vehicleId)
    : fleetData.trucks.findIndex(t => t.id === vehicleId);

  if (vehicleType === 'ship') {
    fleetData.ships[vehicleIndex].status = 'In Transit';
  } else {
    fleetData.trucks[vehicleIndex].status = 'In Transit';
  }

  // Yeni sefer ekle
  if (!fleetData.trips) {
    fleetData.trips = [];
  }

  const newTrip = {
    id: `TRP${String(fleetData.trips.length + 1).padStart(3, '0')}`,
    vehicleId: vehicle.id,
    vehicleName: vehicle.name,
    vehicleType: vehicleType,
    containers: vehicle.assignedContainers,
    distance: distance,
    tripExpense: tripExpense,
    date: new Date().toISOString(),
    status: 'In Progress'
  };

  fleetData.trips.push(newTrip);

  // Fleet data'yı güncelle
  StorageManager.updateFleetData(fleetData);

  alert(`🚀 Sefer başladı!\n\nAraç: ${vehicle.name}\nKonteyner Sayısı: ${vehicle.assignedContainers.length}\nMesafe: ${distance} km\nSefer Maliyeti: ${Utils.formatCurrency(tripExpense)}`);

  loadFleetPage();
  loadDashboard();
}

// Finansal raporlar sayfasını yükle
function loadFinancialPage() {
  const financial = StorageManager.getFinancialData();
  
  if (!financial || !financial.financialSummary) {
    console.error('Finansal veri bulunamadı');
    return;
  }

  const summary = financial.financialSummary;

  // Özet kartlarını güncelle
  document.getElementById('financialTotalRevenue').textContent = Utils.formatCurrency(summary.totalRevenue);
  document.getElementById('financialTotalExpenses').textContent = Utils.formatCurrency(summary.totalExpenses);
  document.getElementById('financialNetIncome').textContent = Utils.formatCurrency(summary.netIncome);
  document.getElementById('financialNetProfit').textContent = Utils.formatCurrency(summary.profitAfterTax);

  // Aylık trend grafiğini oluştur
  loadMonthlyTrendChart(financial.revenueByMonth || []);

  // Gider kategorileri grafiğini oluştur
  loadExpenseCategoryChart(financial.expenses || []);

  // Giderler tablosunu yükle
  loadExpensesTable(financial.expenses || []);
}

// Aylık trend grafiğini yükle
function loadMonthlyTrendChart(monthlyData) {
  const container = document.getElementById('monthlyTrendChart');
  container.innerHTML = '';

  if (!monthlyData || monthlyData.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">Veri bulunamadı</p>';
    return;
  }

  // En yüksek değeri bul (ölçek için)
  const maxValue = Math.max(
    ...monthlyData.map(m => Math.max(m.revenue, m.expenses, m.profit))
  );

  monthlyData.forEach(month => {
    const monthName = new Date(month.month + '-01').toLocaleDateString('tr-TR', { month: 'short', year: 'numeric' });
    
    const revenuePercent = (month.revenue / maxValue) * 100;
    const expensesPercent = (month.expenses / maxValue) * 100;
    const profitPercent = (month.profit / maxValue) * 100;

    const chartItem = document.createElement('div');
    chartItem.className = 'financial-chart-item';
    chartItem.innerHTML = `
      <div class="financial-chart-label">${monthName}</div>
      <div class="financial-chart-bars">
        <div class="financial-chart-bar-group">
          <div class="financial-chart-bar-label">Gelir</div>
          <div class="financial-chart-bar">
            <div class="financial-chart-bar-fill revenue" style="width: ${revenuePercent}%"></div>
          </div>
          <div class="financial-chart-bar-value">${Utils.formatCurrency(month.revenue)}</div>
        </div>
        <div class="financial-chart-bar-group">
          <div class="financial-chart-bar-label">Gider</div>
          <div class="financial-chart-bar">
            <div class="financial-chart-bar-fill expense" style="width: ${expensesPercent}%"></div>
          </div>
          <div class="financial-chart-bar-value">${Utils.formatCurrency(month.expenses)}</div>
        </div>
        <div class="financial-chart-bar-group">
          <div class="financial-chart-bar-label">Kar</div>
          <div class="financial-chart-bar">
            <div class="financial-chart-bar-fill profit" style="width: ${profitPercent}%"></div>
          </div>
          <div class="financial-chart-bar-value">${Utils.formatCurrency(month.profit)}</div>
        </div>
      </div>
    `;
    container.appendChild(chartItem);
  });
}

// Gider kategorileri grafiğini yükle
function loadExpenseCategoryChart(expenses) {
  const container = document.getElementById('expenseCategoryChart');
  container.innerHTML = '';

  if (!expenses || expenses.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">Gider verisi bulunamadı</p>';
    return;
  }

  // Kategorilere göre grupla
  const categoryTotals = {};
  expenses.forEach(expense => {
    const category = expense.category || 'Diğer';
    categoryTotals[category] = (categoryTotals[category] || 0) + expense.amount;
  });

  // Toplam gideri hesapla
  const totalExpenses = Object.values(categoryTotals).reduce((sum, val) => sum + val, 0);

  // Kategorileri göster
  Object.entries(categoryTotals).forEach(([category, amount]) => {
    const percent = (amount / totalExpenses) * 100;
    
    const categoryItem = document.createElement('div');
    categoryItem.className = 'expense-category-item';
    categoryItem.innerHTML = `
      <div class="expense-category-header">
        <span class="expense-category-name">${category}</span>
        <span class="expense-category-amount">${Utils.formatCurrency(amount)}</span>
      </div>
      <div class="expense-category-bar">
        <div class="expense-category-fill" style="width: ${percent}%"></div>
      </div>
      <div class="expense-category-percent">${percent.toFixed(1)}%</div>
    `;
    container.appendChild(categoryItem);
  });
}

// Giderler tablosunu yükle
function loadExpensesTable(expenses) {
  const tbody = document.getElementById('expensesTableBody');
  tbody.innerHTML = '';

  if (!expenses || expenses.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">Gider kaydı bulunamadı</td></tr>';
    return;
  }

  // Tarihe göre sırala (en yeni önce)
  const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

  sortedExpenses.forEach(expense => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>${expense.id}</strong></td>
      <td><span class="badge badge-info">${expense.category}</span></td>
      <td>${expense.description}</td>
      <td><strong>${Utils.formatCurrency(expense.amount)}</strong></td>
      <td>${Utils.formatShortDate(expense.date)}</td>
      <td>${expense.vehicleId || '-'}</td>
    `;
    tbody.appendChild(row);
  });
}

// Envanter istatistikleri sayfasını yükle
function loadInventoryPage() {
  const inventory = StorageManager.getInventoryStats();
  
  if (!inventory || !inventory.statistics) {
    console.error('Envanter verisi bulunamadı');
    return;
  }

  const stats = inventory.statistics.totalShipped || {};
  const revenue = inventory.statistics.totalRevenue || {};
  const avgWeight = inventory.statistics.averageWeight || {};

  // Soğuk ürünler
  const coldStats = stats.Cold || { totalWeight: 0, shipmentCount: 0 };
  document.getElementById('coldTotalWeight').textContent = Utils.formatWeight(coldStats.totalWeight);
  document.getElementById('coldStats').textContent = `${coldStats.shipmentCount} gönderi`;
  document.getElementById('coldAvgWeight').textContent = Utils.formatWeight(avgWeight.Cold || 0);
  document.getElementById('coldRevenue').textContent = Utils.formatCurrency(revenue.Cold || 0);
  
  // Soğuk ürünler stok bilgisi
  const coldInventory = inventory.inventory?.Cold || { currentStock: 0, minStock: 0 };
  document.getElementById('coldRemainingStock').textContent = Utils.formatWeight(coldInventory.currentStock);
  document.getElementById('coldMinStock').textContent = Utils.formatWeight(coldInventory.minStock);
  checkLowStock('Cold', coldInventory, 'coldStockAlert');

  // Normal ürünler
  const normalStats = stats.Normal || { totalWeight: 0, shipmentCount: 0 };
  document.getElementById('normalTotalWeight').textContent = Utils.formatWeight(normalStats.totalWeight);
  document.getElementById('normalStats').textContent = `${normalStats.shipmentCount} gönderi`;
  document.getElementById('normalAvgWeight').textContent = Utils.formatWeight(avgWeight.Normal || 0);
  document.getElementById('normalRevenue').textContent = Utils.formatCurrency(revenue.Normal || 0);
  
  // Normal ürünler stok bilgisi
  const normalInventory = inventory.inventory?.Normal || { currentStock: 0, minStock: 0 };
  document.getElementById('normalRemainingStock').textContent = Utils.formatWeight(normalInventory.currentStock);
  document.getElementById('normalMinStock').textContent = Utils.formatWeight(normalInventory.minStock);
  checkLowStock('Normal', normalInventory, 'normalStockAlert');

  // Sıcak ürünler
  const hotStats = stats.Hot || { totalWeight: 0, shipmentCount: 0 };
  document.getElementById('hotTotalWeight').textContent = Utils.formatWeight(hotStats.totalWeight);
  document.getElementById('hotStats').textContent = `${hotStats.shipmentCount} gönderi`;
  document.getElementById('hotAvgWeight').textContent = Utils.formatWeight(avgWeight.Hot || 0);
  document.getElementById('hotRevenue').textContent = Utils.formatCurrency(revenue.Hot || 0);
  
  // Sıcak ürünler stok bilgisi
  const hotInventory = inventory.inventory?.Hot || { currentStock: 0, minStock: 0 };
  document.getElementById('hotRemainingStock').textContent = Utils.formatWeight(hotInventory.currentStock);
  document.getElementById('hotMinStock').textContent = Utils.formatWeight(hotInventory.minStock);
  checkLowStock('Hot', hotInventory, 'hotStockAlert');

  // Aylık trend grafiğini yükle
  loadInventoryMonthlyTrendChart(inventory.monthlyTrends || []);

  // Son gönderileri yükle
  loadRecentShipmentsByType(inventory.recentShipments || {});
}

// Envanter aylık trend grafiğini yükle
function loadInventoryMonthlyTrendChart(monthlyTrends) {
  const container = document.getElementById('inventoryMonthlyTrendChart');
  container.innerHTML = '';

  if (!monthlyTrends || monthlyTrends.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">Veri bulunamadı</p>';
    return;
  }

  // En yüksek değeri bul (ölçek için)
  const maxValue = Math.max(
    ...monthlyTrends.map(m => Math.max(m.Cold || 0, m.Normal || 0, m.Hot || 0))
  );

  monthlyTrends.forEach(month => {
    const monthName = new Date(month.month + '-01').toLocaleDateString('tr-TR', { month: 'short', year: 'numeric' });
    
    const coldPercent = ((month.Cold || 0) / maxValue) * 100;
    const normalPercent = ((month.Normal || 0) / maxValue) * 100;
    const hotPercent = ((month.Hot || 0) / maxValue) * 100;

    const chartItem = document.createElement('div');
    chartItem.className = 'financial-chart-item';
    chartItem.innerHTML = `
      <div class="financial-chart-label">${monthName}</div>
      <div class="financial-chart-bars">
        <div class="financial-chart-bar-group">
          <div class="financial-chart-bar-label">❄️ Soğuk</div>
          <div class="financial-chart-bar">
            <div class="financial-chart-bar-fill revenue" style="width: ${coldPercent}%"></div>
          </div>
          <div class="financial-chart-bar-value">${Utils.formatWeight(month.Cold || 0)}</div>
        </div>
        <div class="financial-chart-bar-group">
          <div class="financial-chart-bar-label">📦 Normal</div>
          <div class="financial-chart-bar">
            <div class="financial-chart-bar-fill profit" style="width: ${normalPercent}%"></div>
          </div>
          <div class="financial-chart-bar-value">${Utils.formatWeight(month.Normal || 0)}</div>
        </div>
        <div class="financial-chart-bar-group">
          <div class="financial-chart-bar-label">🌡️ Sıcak</div>
          <div class="financial-chart-bar">
            <div class="financial-chart-bar-fill expense" style="width: ${hotPercent}%"></div>
          </div>
          <div class="financial-chart-bar-value">${Utils.formatWeight(month.Hot || 0)}</div>
        </div>
      </div>
    `;
    container.appendChild(chartItem);
  });
}

// Sıcaklık tipine göre son gönderileri yükle
function loadRecentShipmentsByType(recentShipments) {
  // Soğuk ürünler
  loadRecentShipmentsTable('coldShipmentsTable', recentShipments.Cold || []);
  
  // Normal ürünler
  loadRecentShipmentsTable('normalShipmentsTable', recentShipments.Normal || []);
  
  // Sıcak ürünler
  loadRecentShipmentsTable('hotShipmentsTable', recentShipments.Hot || []);
}

// Son gönderiler tablosunu yükle
function loadRecentShipmentsTable(tableId, shipments) {
  const tbody = document.getElementById(tableId);
  tbody.innerHTML = '';

  if (!shipments || shipments.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; color: var(--text-secondary);">Gönderi bulunamadı</td></tr>';
    return;
  }

  // Tarihe göre sırala (en yeni önce)
  const sortedShipments = [...shipments].sort((a, b) => new Date(b.date) - new Date(a.date));

  sortedShipments.forEach(shipment => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${shipment.productName}</td>
      <td><strong>${Utils.formatWeight(shipment.weight)}</strong></td>
      <td>${Utils.formatShortDate(shipment.date)}</td>
    `;
    tbody.appendChild(row);
  });
}

// Düşük stok kontrolü ve uyarı gösterimi
function checkLowStock(temperatureType, inventory, alertElementId) {
  const alertElement = document.getElementById(alertElementId);
  
  if (!inventory || !inventory.currentStock || !inventory.minStock) {
    alertElement.style.display = 'none';
    return;
  }

  if (inventory.currentStock < inventory.minStock) {
    const typeNames = {
      'Cold': 'Soğuk',
      'Normal': 'Normal',
      'Hot': 'Sıcak'
    };
    
    alertElement.innerHTML = `
      <div style="padding: var(--spacing-sm); background: #fee2e2; border-left: 4px solid #ef4444; border-radius: var(--radius-md); color: #991b1b;">
        <strong>⚠️ Düşük Stok Uyarısı!</strong><br>
        <small>${typeNames[temperatureType]} ürün stoğu minimum seviyenin altına düştü. Lütfen yeniden stoklayın.</small>
      </div>
    `;
    alertElement.style.display = 'block';
  } else {
    alertElement.style.display = 'none';
  }
}

// Reports sayfasını yükle
function loadReportsPage() {
  const shipments = StorageManager.getShipments();
  const containers = StorageManager.getActiveContainers();
  const financial = StorageManager.getFinancialData();
  const fleetData = StorageManager.getFleetData();

  // Finansal özet
  if (financial && financial.financialSummary) {
    document.getElementById('reportTotalRevenue').textContent = Utils.formatCurrency(financial.financialSummary.totalRevenue);
    document.getElementById('reportTotalExpenses').textContent = Utils.formatCurrency(financial.financialSummary.totalExpenses);
  }

  // Toplam gönderi
  document.getElementById('reportTotalShipments').textContent = shipments.length;

  // Ortalama konteyner kullanım oranı
  const avgUtilization = containers.length > 0
    ? Math.round(containers.reduce((sum, c) => sum + (c.utilizationRate || 0), 0) / containers.length)
    : 0;
  document.getElementById('reportAvgUtilization').textContent = `${avgUtilization}%`;

  // En popüler rotalar
  loadPopularRoutes(shipments);

  // Toplam kat edilen mesafe
  loadTotalDistance(shipments, fleetData);

  // Detaylı rapor tablosu
  loadReportDetailsTable(shipments, containers, financial, fleetData);
}

// En popüler rotaları yükle
function loadPopularRoutes(shipments) {
  const routes = {};
  
  shipments.forEach(shipment => {
    const route = `Muğla → ${shipment.destination.city}, ${shipment.destination.country}`;
    routes[route] = (routes[route] || 0) + 1;
  });

  // En çok kullanılan rotaları sırala
  const sortedRoutes = Object.entries(routes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const container = document.getElementById('popularRoutesList');
  container.innerHTML = '';

  if (sortedRoutes.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">Henüz rota verisi yok</p>';
    return;
  }

  sortedRoutes.forEach(([route, count], index) => {
    const routeItem = document.createElement('div');
    routeItem.style.cssText = 'padding: var(--spacing-md); margin-bottom: var(--spacing-sm); background: var(--gray-100); border-radius: var(--radius-md); display: flex; justify-content: space-between; align-items: center;';
    routeItem.innerHTML = `
      <div>
        <strong>${index + 1}. ${route}</strong>
      </div>
      <div style="font-size: 1.1rem; font-weight: bold; color: var(--primary-color);">
        ${count} gönderi
      </div>
    `;
    container.appendChild(routeItem);
  });
}

// Toplam kat edilen mesafeyi hesapla ve göster
function loadTotalDistance(shipments, fleetData) {
  let totalDistance = 0;

  // Gönderilerden mesafe topla
  shipments.forEach(shipment => {
    if (shipment.distance && shipment.distance > 0) {
      totalDistance += shipment.distance;
    }
  });

  // Tamamlanmış seferlerden mesafe topla
  if (fleetData && fleetData.trips) {
    fleetData.trips.forEach(trip => {
      if (trip.distance && trip.distance > 0) {
        totalDistance += trip.distance;
      }
    });
  }

  document.getElementById('reportTotalDistance').textContent = Utils.formatDistance(totalDistance);
}

// Detaylı rapor tablosunu yükle
function loadReportDetailsTable(shipments, containers, financial, fleetData) {
  const tbody = document.getElementById('reportDetailsTable');
  tbody.innerHTML = '';

  const financialSummary = financial && financial.financialSummary ? financial.financialSummary : {};
  const avgUtilization = containers.length > 0
    ? Math.round(containers.reduce((sum, c) => sum + (c.utilizationRate || 0), 0) / containers.length)
    : 0;

  // En popüler rotayı bul
  const routes = {};
  shipments.forEach(s => {
    const route = `${s.destination.city}, ${s.destination.country}`;
    routes[route] = (routes[route] || 0) + 1;
  });
  const mostPopularRoute = Object.entries(routes).sort((a, b) => b[1] - a[1])[0];
  const popularRouteText = mostPopularRoute ? `Muğla → ${mostPopularRoute[0]}` : '-';

  // Toplam mesafe
  let totalDistance = 0;
  shipments.forEach(s => { if (s.distance) totalDistance += s.distance; });
  if (fleetData && fleetData.trips) {
    fleetData.trips.forEach(t => { if (t.distance) totalDistance += t.distance; });
  }

  const reportData = [
    { metric: 'Toplam Gelir', value: Utils.formatCurrency(financialSummary.totalRevenue || 0) },
    { metric: 'Toplam Filo Gideri', value: Utils.formatCurrency(financialSummary.fleetExpenses || 0) },
    { metric: 'Diğer Giderler', value: Utils.formatCurrency(financialSummary.otherExpenses || 0) },
    { metric: 'Net Gelir', value: Utils.formatCurrency(financialSummary.netIncome || 0) },
    { metric: 'Vergi (%20)', value: Utils.formatCurrency(financialSummary.tax || 0) },
    { metric: 'Vergi Sonrası Kar', value: Utils.formatCurrency(financialSummary.profitAfterTax || 0) },
    { metric: 'Toplam Gönderi', value: shipments.length.toString() },
    { metric: 'Ortalama Konteyner Kullanım Oranı', value: `${avgUtilization}%` },
    { metric: 'En Popüler Rota', value: popularRouteText },
    { metric: 'Toplam Kat Edilen Mesafe', value: Utils.formatDistance(totalDistance) }
  ];

  reportData.forEach(item => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>${item.metric}</strong></td>
      <td>${item.value}</td>
    `;
    tbody.appendChild(row);
  });
}

// PDF raporu oluştur ve indir
function generatePDFReport() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const shipments = StorageManager.getShipments();
  const containers = StorageManager.getActiveContainers();
  const financial = StorageManager.getFinancialData();
  const fleetData = StorageManager.getFleetData();

  const financialSummary = financial && financial.financialSummary ? financial.financialSummary : {};
  const avgUtilization = containers.length > 0
    ? Math.round(containers.reduce((sum, c) => sum + (c.utilizationRate || 0), 0) / containers.length)
    : 0;

  // En popüler rotayı bul
  const routes = {};
  shipments.forEach(s => {
    const route = `${s.destination.city}, ${s.destination.country}`;
    routes[route] = (routes[route] || 0) + 1;
  });
  const mostPopularRoute = Object.entries(routes).sort((a, b) => b[1] - a[1])[0];
  const popularRouteText = mostPopularRoute ? `Muğla → ${mostPopularRoute[0]}` : '-';

  // Toplam mesafe
  let totalDistance = 0;
  shipments.forEach(s => { if (s.distance) totalDistance += s.distance; });
  if (fleetData && fleetData.trips) {
    fleetData.trips.forEach(t => { if (t.distance) totalDistance += t.distance; });
  }

  // Türkçe karakter desteği için helper fonksiyon
  const addText = (text, x, y, options = {}) => {
    // jsPDF'in varsayılan fontu Türkçe karakterleri desteklemiyor
    // Bu yüzden karakterleri direkt Unicode olarak yazıyoruz
    // jsPDF 2.x Unicode string'leri destekler ama font Türkçe karakterleri içermeyebilir
    doc.text(text, x, y, options);
  };

  // PDF içeriği
  let yPos = 20;
  
  // Başlık
  doc.setFontSize(20);
  doc.text('Transport Management System', 105, yPos, { align: 'center' });
  yPos += 10;
  
  doc.setFontSize(14);
  addText('Kapsamlı Rapor', 105, yPos, { align: 'center' });
  yPos += 15;

  doc.setFontSize(10);
  const reportDate = new Date().toLocaleDateString('tr-TR');
  addText(`Rapor Tarihi: ${reportDate}`, 105, yPos, { align: 'center' });
  yPos += 15;

  // Finansal özet
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  addText('Finansal Özet', 20, yPos);
  yPos += 8;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  addText(`Toplam Gelir: ${Utils.formatCurrency(financialSummary.totalRevenue || 0)}`, 20, yPos);
  yPos += 6;
  addText(`Toplam Filo Gideri: ${Utils.formatCurrency(financialSummary.fleetExpenses || 0)}`, 20, yPos);
  yPos += 6;
  addText(`Diğer Giderler: ${Utils.formatCurrency(financialSummary.otherExpenses || 0)}`, 20, yPos);
  yPos += 6;
  addText(`Net Gelir: ${Utils.formatCurrency(financialSummary.netIncome || 0)}`, 20, yPos);
  yPos += 6;
  addText(`Vergi (%20): ${Utils.formatCurrency(financialSummary.tax || 0)}`, 20, yPos);
  yPos += 6;
  addText(`Vergi Sonrası Kar: ${Utils.formatCurrency(financialSummary.profitAfterTax || 0)}`, 20, yPos);
  yPos += 10;

  // Operasyonel metrikler
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  addText('Operasyonel Metrikler', 20, yPos);
  yPos += 8;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  addText(`Toplam Gönderi: ${shipments.length}`, 20, yPos);
  yPos += 6;
  addText(`Ortalama Konteyner Kullanım Oranı: ${avgUtilization}%`, 20, yPos);
  yPos += 6;
  addText(`En Popüler Rota: ${popularRouteText}`, 20, yPos);
  yPos += 6;
  addText(`Toplam Kat Edilen Mesafe: ${Utils.formatDistance(totalDistance)}`, 20, yPos);
  yPos += 10;

  // Sayfa sonu kontrolü
  if (yPos > 250) {
    doc.addPage();
    yPos = 20;
  }

  // Konteyner istatistikleri
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  addText('Konteyner İstatistikleri', 20, yPos);
  yPos += 8;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  addText(`Toplam Aktif Konteyner: ${containers.length}`, 20, yPos);
  yPos += 6;

  // Sıcaklık tipine göre dağılım
  const cold = containers.filter(c => c.temperatureType === 'Cold').length;
  const normal = containers.filter(c => c.temperatureType === 'Normal').length;
  const hot = containers.filter(c => c.temperatureType === 'Hot').length;
  
  addText(`Soğuk: ${cold} | Normal: ${normal} | Sıcak: ${hot}`, 20, yPos);
  yPos += 10;

  // PDF'i indir
  const fileName = `Transport_Report_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
}

// Global fonksiyonlar (HTML'den erişilebilir olması için)
window.navigateTo = navigateTo;
window.updateShipmentStatus = updateShipmentStatus;
window.viewShipmentDetails = viewShipmentDetails;
window.runOptimization = runOptimization;
window.openAssignModal = openAssignModal;
window.closeAssignModal = closeAssignModal;
window.confirmAssignment = confirmAssignment;
window.startTrip = startTrip;
window.generatePDFReport = generatePDFReport;