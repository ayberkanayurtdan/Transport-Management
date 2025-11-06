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
    'inventory': { title: 'Envanter İstatistikleri', subtitle: 'Sıcaklık tiplerine göre gönderi analizi' }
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
      // Finansal raporlar sayfası
      break;
    case 'inventory':
      // Envanter sayfası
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

// Atama modalını aç
function openAssignModal(vehicleId, vehicleType) {
  selectedVehicle = { id: vehicleId, type: vehicleType };

  // Ready durumundaki konteynerleri getir
  const containers = StorageManager.getActiveContainers()
    .filter(c => c.status === 'Ready' && !c.assignedVehicle);

  const select = document.getElementById('containerSelect');
  select.innerHTML = '<option value="">Konteyner seçiniz...</option>';

  containers.forEach(container => {
    const option = document.createElement('option');
    option.value = container.id;
    option.textContent = `${container.id} - ${container.containerType} (${container.currentLoad}kg / ${container.capacity}kg - ${container.utilizationRate}%)`;
    select.appendChild(option);
  });

  // Container seçildiğinde bilgi göster
  select.onchange = function() {
    const containerId = this.value;
    if (containerId) {
      const container = containers.find(c => c.id === containerId);
      const infoDiv = document.getElementById('selectedContainerInfo');
      infoDiv.innerHTML = `
        <strong>${container.containerType}</strong><br>
        Yük: ${Utils.formatWeight(container.currentLoad)} / ${Utils.formatWeight(container.capacity)}<br>
        Doluluk: ${container.utilizationRate}%<br>
        Gönderi Sayısı: ${container.shipments.length}
      `;
      infoDiv.style.display = 'block';
    } else {
      document.getElementById('selectedContainerInfo').style.display = 'none';
    }
  };

  document.getElementById('assignModal').style.display = 'flex';
}

// Modal kapat
function closeAssignModal() {
  document.getElementById('assignModal').style.display = 'none';
  document.getElementById('containerSelect').value = '';
  document.getElementById('tripDistance').value = '';
  document.getElementById('selectedContainerInfo').style.display = 'none';
  selectedVehicle = null;
}

// Atamayı onayla
function confirmAssignment() {
  const containerId = document.getElementById('containerSelect').value;
  const distance = parseFloat(document.getElementById('tripDistance').value);

  if (!containerId) {
    alert('Lütfen bir konteyner seçin!');
    return;
  }

  if (!distance || distance <= 0) {
    alert('Lütfen geçerli bir mesafe girin!');
    return;
  }

  // Konteyner ve araç bilgilerini al
  const container = StorageManager.getActiveContainers().find(c => c.id === containerId);
  const fleetData = StorageManager.getFleetData();
  const vehicles = [...fleetData.ships, ...fleetData.trucks];
  const vehicle = vehicles.find(v => v.id === selectedVehicle.id);

  // Kapasite kontrolü
  const currentLoad = vehicle.currentLoad || 0;
  if (currentLoad + container.currentLoad > vehicle.capacity) {
    alert(`Kapasite yetersiz!\n\nAraç Kapasitesi: ${vehicle.capacity} kg\nMevcut Yük: ${currentLoad} kg\nEklenecek: ${container.currentLoad} kg\nToplam: ${currentLoad + container.currentLoad} kg`);
    return;
  }

  // Konteyner durumunu güncelle
  StorageManager.updateContainer(containerId, {
    assignedVehicle: vehicle.id,
    status: 'Loading'
  });

  // Araç durumunu güncelle
  const vehicleIndex = selectedVehicle.type === 'ship' 
    ? fleetData.ships.findIndex(s => s.id === vehicle.id)
    : fleetData.trucks.findIndex(t => t.id === vehicle.id);

  if (selectedVehicle.type === 'ship') {
    fleetData.ships[vehicleIndex].status = 'Loading';
    fleetData.ships[vehicleIndex].currentLoad = currentLoad + container.currentLoad;
    if (!fleetData.ships[vehicleIndex].assignedContainers) {
      fleetData.ships[vehicleIndex].assignedContainers = [];
    }
    fleetData.ships[vehicleIndex].assignedContainers.push(containerId);
    fleetData.ships[vehicleIndex].pendingDistance = distance; // Mesafeyi kaydet
  } else {
    fleetData.trucks[vehicleIndex].status = 'Loading';
    fleetData.trucks[vehicleIndex].currentLoad = currentLoad + container.currentLoad;
    if (!fleetData.trucks[vehicleIndex].assignedContainers) {
      fleetData.trucks[vehicleIndex].assignedContainers = [];
    }
    fleetData.trucks[vehicleIndex].assignedContainers.push(containerId);
    fleetData.trucks[vehicleIndex].pendingDistance = distance; // Mesafeyi kaydet
  }

  // Fleet data'yı güncelle
  StorageManager.updateFleetData(fleetData);

  alert(`✅ Konteyner araca yüklendi!\n\nAraç: ${vehicle.name}\nKonteyner: ${containerId}\nYeni Yük: ${currentLoad + container.currentLoad} kg / ${vehicle.capacity} kg\n\nDaha fazla konteyner ekleyebilir veya "Seferi Başlat" ile yola çıkabilirsiniz.`);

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

// Global fonksiyonlar (HTML'den erişilebilir olması için)
window.navigateTo = navigateTo;
window.updateShipmentStatus = updateShipmentStatus;
window.viewShipmentDetails = viewShipmentDetails;
window.runOptimization = runOptimization;
window.openAssignModal = openAssignModal;
window.closeAssignModal = closeAssignModal;
window.confirmAssignment = confirmAssignment;
window.startTrip = startTrip;