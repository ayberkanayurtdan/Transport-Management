// customer.js - Müşteri Sayfası İşlemleri

// Sayfa yüklendiğinde
document.addEventListener('DOMContentLoaded', async () => {
  // Oturum kontrolü
  const currentUser = Utils.checkAuth();
  if (!currentUser || currentUser.role !== 'customer') {
    window.location.href = 'index.html';
    return;
  }

  // Kullanıcı adını göster
  document.getElementById('userName').textContent = currentUser.fullName;

  // Ülke listesini yükle
  loadCountries();

  // İstatistikleri yükle
  loadStats();

  // Geçmişi yükle
  loadHistory();

  // Event listeners
  setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
  // Çıkış butonu
  document.getElementById('logoutBtn').addEventListener('click', Utils.logout);

  // Tab değiştirme
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Fiyat hesaplama
  document.getElementById('calculateBtn').addEventListener('click', calculatePrice);

  // Form gönderme
  document.getElementById('shipmentForm').addEventListener('submit', createShipment);

  // Takip butonu
  document.getElementById('trackBtn').addEventListener('click', trackShipment);

  // Hero section'daki "Yeni Gönderi" butonu
  document.getElementById('createShipmentBtn').addEventListener('click', () => {
    switchTab('create');
  });
}

// Tab değiştirme
function switchTab(tab) {
  // Tüm tab butonlarını pasif yap
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });

  // Tüm tab içeriklerini gizle
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.remove('active');
  });

  // Seçili tab'ı aktif yap
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
  document.getElementById(`${tab}Tab`).classList.add('active');
}

// Ülke listesini yükle
function loadCountries() {
  const distances = StorageManager.getDistances();
  const countrySelect = document.getElementById('country');
  
  // Ülkeleri alfabetik sıraya koy
  const countries = Object.keys(distances).sort();
  
  countries.forEach(country => {
    const option = document.createElement('option');
    option.value = country;
    option.textContent = country;
    countrySelect.appendChild(option);
  });
}

// İstatistikleri yükle
function loadStats() {
  const currentUser = StorageManager.getCurrentUser();
  const allShipments = StorageManager.getShipments();
  
  // Sadece bu kullanıcının gönderilerini filtrele
  const userShipments = allShipments.filter(s => s.customerEmail === currentUser.email);
  
  const total = userShipments.length;
  const pending = userShipments.filter(s => s.status === 'Pending' || s.status === 'In Transit').length;
  const delivered = userShipments.filter(s => s.status === 'Delivered').length;
  
  document.getElementById('totalShipments').textContent = total;
  document.getElementById('pendingShipments').textContent = pending;
  document.getElementById('deliveredShipments').textContent = delivered;
}

// Fiyat hesaplama
function calculatePrice() {
  const country = document.getElementById('country').value;
  const containerSize = document.getElementById('containerSize').value;
  const weight = parseFloat(document.getElementById('weight').value);

  // Validasyon
  if (!country || !containerSize || !weight) {
    alert('Lütfen tüm alanları doldurun!');
    return;
  }

  // Konteyner kapasitesi kontrolü
  const capacity = Utils.getContainerCapacity(containerSize);
  if (weight > capacity) {
    alert(`Bu ağırlık için ${containerSize} konteyner uygun değil! Maksimum kapasite: ${capacity} kg`);
    return;
  }

  // Mesafe ve fiyat hesapla
  const distance = StorageManager.getDistance(country);
  const temperatureType = document.getElementById('temperatureType').value;
  const totalPrice = Utils.calculatePrice(distance, containerSize, temperatureType);
  const pricePerKm = Utils.getContainerPrice(containerSize);
  const deliveryDays = Utils.calculateDeliveryDays(distance);

  // Sonuçları göster
  document.getElementById('resultDistance').textContent = Utils.formatDistance(distance);
  document.getElementById('resultPricePerKm').textContent = Utils.formatCurrency(pricePerKm) + '/km';
  document.getElementById('resultDelivery').textContent = `${deliveryDays} gün`;
  document.getElementById('resultTotal').textContent = Utils.formatCurrency(totalPrice);

  // Sonuç bölümünü göster
  document.getElementById('priceResult').style.display = 'block';

  // Submit butonunu aktif et
  document.getElementById('submitBtn').disabled = false;
}

// Gönderi oluştur
function createShipment(e) {
  e.preventDefault();

  const currentUser = StorageManager.getCurrentUser();
  const productName = document.getElementById('productName').value;
  const temperatureType = document.getElementById('temperatureType').value;
  const weight = parseFloat(document.getElementById('weight').value);
  const containerSize = document.getElementById('containerSize').value;
  const country = document.getElementById('country').value;
  const city = document.getElementById('city').value;

  // Hesaplamalar
  const distance = StorageManager.getDistance(country);
  const pricePerKm = Utils.getContainerPrice(containerSize);
  const totalPrice = Utils.calculatePrice(distance, containerSize, temperatureType);
  const deliveryDays = Utils.calculateDeliveryDays(distance);

  // Yeni gönderi objesi
  const shipment = {
    customerName: currentUser.fullName,
    customerEmail: currentUser.email,
    productName: productName,
    temperatureType: temperatureType,
    weight: weight,
    destination: {
      city: city,
      country: country
    },
    containerSize: containerSize,
    containerType: `${containerSize}-${temperatureType}`,
    containerId: null, // Admin tarafından atanacak
    distance: distance,
    pricePerKm: pricePerKm,
    totalPrice: totalPrice,
    estimatedDeliveryDays: deliveryDays,
    deliveryDate: null,
    imageBase64: ''
  };

  // Gönderiyi kaydet
  const savedShipment = StorageManager.addShipment(shipment);

  if (savedShipment) {
    alert(`Gönderi başarıyla oluşturuldu! Sipariş No: ${savedShipment.id}`);
    
    // Formu temizle
    document.getElementById('shipmentForm').reset();
    document.getElementById('priceResult').style.display = 'none';
    document.getElementById('submitBtn').disabled = true;

    // İstatistikleri ve geçmişi güncelle
    loadStats();
    loadHistory();

    // Geçmiş tab'ına geç
    switchTab('history');
  } else {
    alert('Gönderi oluşturulamadı. Lütfen tekrar deneyin.');
  }
}

// Geçmişi yükle
function loadHistory() {
  const currentUser = StorageManager.getCurrentUser();
  const allShipments = StorageManager.getShipments();
  
  // Sadece bu kullanıcının gönderilerini filtrele
  const userShipments = allShipments.filter(s => s.customerEmail === currentUser.email);
  
  // En yeniden eskiye sırala
  userShipments.sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate));

  const tbody = document.getElementById('historyTableBody');
  tbody.innerHTML = '';

  if (userShipments.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 40px; color: var(--text-secondary);">
          Henüz gönderi bulunmuyor.
        </td>
      </tr>
    `;
    return;
  }

  userShipments.forEach(shipment => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><strong>${shipment.id}</strong></td>
      <td>
        ${shipment.productName}<br>
        <small>${Utils.getTempBadge(shipment.temperatureType)}</small>
      </td>
      <td>
        ${shipment.destination.city}<br>
        <small style="color: var(--text-secondary);">${shipment.destination.country}</small>
      </td>
      <td>${Utils.formatWeight(shipment.weight)}</td>
      <td><strong>${Utils.formatCurrency(shipment.totalPrice)}</strong></td>
      <td>${Utils.getStatusBadge(shipment.status)}</td>
      <td><small>${Utils.formatShortDate(shipment.createdDate)}</small></td>
    `;
    tbody.appendChild(row);
  });
}

// Gönderi takibi
function trackShipment() {
  const trackingId = document.getElementById('trackingId').value.trim().toUpperCase();
  
  if (!trackingId) {
    alert('Lütfen sipariş numarası girin!');
    return;
  }

  const allShipments = StorageManager.getShipments();
  const shipment = allShipments.find(s => s.id === trackingId);

  const resultDiv = document.getElementById('trackingResult');

  if (!shipment) {
    resultDiv.innerHTML = `
      <div class="alert alert-error">
        ❌ Gönderi bulunamadı! Sipariş numarasını kontrol edin.
      </div>
    `;
    resultDiv.style.display = 'block';
    return;
  }

  // Tracking timeline
  const timeline = getTrackingTimeline(shipment.status);

  resultDiv.innerHTML = `
    <div class="tracking-card">
      <div class="tracking-header">
        <div>
          <div class="tracking-id">${shipment.id}</div>
          <small style="color: var(--text-secondary);">${shipment.productName}</small>
        </div>
        <div>
          ${Utils.getStatusBadge(shipment.status)}
        </div>
      </div>

      <div class="tracking-info">
        <div class="tracking-item">
          <label>Varış Noktası</label>
          <strong>${shipment.destination.city}, ${shipment.destination.country}</strong>
        </div>
        <div class="tracking-item">
          <label>Ağırlık</label>
          <strong>${Utils.formatWeight(shipment.weight)}</strong>
        </div>
        <div class="tracking-item">
          <label>Tahmini Teslimat</label>
          <strong>${shipment.estimatedDeliveryDays} gün</strong>
        </div>
        <div class="tracking-item">
          <label>Toplam Fiyat</label>
          <strong>${Utils.formatCurrency(shipment.totalPrice)}</strong>
        </div>
      </div>

      <div class="tracking-timeline">
        <h4 style="margin-bottom: var(--spacing-md);">Gönderi Durumu</h4>
        ${timeline}
      </div>
    </div>
  `;

  resultDiv.style.display = 'block';
}

// Tracking timeline HTML oluştur
function getTrackingTimeline(status) {
  const statuses = [
    { name: 'Pending', label: 'Sipariş Alındı', icon: '📝' },
    { name: 'Ready', label: 'Hazırlandı', icon: '📦' },
    { name: 'In Transit', label: 'Yolda', icon: '🚚' },
    { name: 'Delivered', label: 'Teslim Edildi', icon: '✅' }
  ];

  const currentIndex = statuses.findIndex(s => s.name === status);

  return statuses.map((s, index) => {
    const isActive = index <= currentIndex;
    const activeClass = isActive ? 'active' : '';
    
    return `
      <div class="timeline-item ${activeClass}">
        <div class="timeline-icon">${s.icon}</div>
        <div class="timeline-content">
          <h4>${s.label}</h4>
          <p>${isActive ? 'Tamamlandı' : 'Bekliyor'}</p>
        </div>
      </div>
    `;
  }).join('');
}