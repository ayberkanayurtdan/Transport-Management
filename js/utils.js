// utils.js - Yardımcı Fonksiyonlar

const Utils = {
  // Para formatı (Türk Lirası)
  formatCurrency(amount) {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 0
    }).format(amount);
  },

  // Tarih formatı
  formatDate(dateString) {
    const date = new Date(dateString);
    return new Intl.DateFormat('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  },

  // Kısa tarih formatı
  formatShortDate(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('tr-TR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  },

  // Ağırlık formatı
  formatWeight(weight) {
    return `${weight.toLocaleString('tr-TR')} kg`;
  },

  // Mesafe formatı
  formatDistance(distance) {
    return `${distance.toLocaleString('tr-TR')} km`;
  },

  // Teslimat süresi hesaplama (mesafeye göre)
  calculateDeliveryDays(distance) {
    if (distance <= 1000) return 3;
    if (distance <= 2500) return 5;
    if (distance <= 5000) return 7;
    if (distance <= 8000) return 10;
    if (distance <= 12000) return 14;
    return 20;
  },

  // Konteyner fiyatı al (boyuta göre)
  getContainerPrice(size) {
    const prices = {
      'Small': 5,
      'Medium': 8,
      'Large': 12
    };
    return prices[size] || 0;
  },

  // Konteyner tip faktörü al (sıcaklık tipine göre)
  getContainerTypeFactor(temperatureType) {
    const factors = {
      'Cold': 1.2,    // Soğuk ürünler %20 daha pahalı
      'Normal': 1.0,  // Normal ürünler standart
      'Hot': 1.1       // Sıcak ürünler %10 daha pahalı
    };
    return factors[temperatureType] || 1.0;
  },

  // Fiyat hesaplama (base_rate × distance × container_type_factor)
  calculatePrice(distance, containerSize, temperatureType) {
    const baseRate = this.getContainerPrice(containerSize);
    const typeFactor = this.getContainerTypeFactor(temperatureType);
    return Math.round(baseRate * distance * typeFactor);
  },

  // Konteyner kapasitesi al
  getContainerCapacity(size) {
    const capacities = {
      'Small': 2000,
      'Medium': 5000,
      'Large': 10000
    };
    return capacities[size] || 0;
  },

  // Durum badge HTML oluştur
  getStatusBadge(status) {
    const badges = {
      'Pending': '<span class="badge badge-pending">Bekliyor</span>',
      'Ready': '<span class="badge badge-info">Hazır</span>',
      'In Transit': '<span class="badge badge-warning">Yolda</span>',
      'Delivered': '<span class="badge badge-success">Teslim Edildi</span>'
    };
    return badges[status] || '<span class="badge badge-pending">Bilinmiyor</span>';
  },

  // Sıcaklık tipi badge HTML oluştur
  getTempBadge(type) {
    const badges = {
      'Cold': '<span class="temp-badge temp-badge-cold"><span class="temp-icon">❄️</span>Soğuk</span>',
      'Normal': '<span class="temp-badge temp-badge-normal"><span class="temp-icon">📦</span>Normal</span>',
      'Hot': '<span class="temp-badge temp-badge-hot"><span class="temp-icon">🌡️</span>Sıcak</span>'
    };
    return badges[type] || '<span class="temp-badge">-</span>';
  },

  // Konteyner boyutu badge HTML oluştur
  getContainerBadge(size) {
    const badges = {
      'Small': '<span class="container-badge container-badge-small">Küçük</span>',
      'Medium': '<span class="container-badge container-badge-medium">Orta</span>',
      'Large': '<span class="container-badge container-badge-large">Büyük</span>'
    };
    return badges[size] || '<span class="container-badge">-</span>';
  },

  // Alert göster
  showAlert(message, type = 'success') {
    const alertClass = `alert-${type}`;
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert ${alertClass}`;
    alertDiv.textContent = message;
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
      alertDiv.remove();
    }, 3000);
  },

  // Loading spinner göster/gizle
  showLoading(button) {
    button.disabled = true;
    button.dataset.originalText = button.innerHTML;
    button.innerHTML = '<span class="spinner"></span> Yükleniyor...';
  },

  hideLoading(button) {
    button.disabled = false;
    button.innerHTML = button.dataset.originalText;
  },

  // Random ID oluştur
  generateId(prefix = 'ID') {
    return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}`;
  },

  // Kullanıcı oturum kontrolü
  checkAuth() {
    const user = StorageManager.getCurrentUser();
    if (!user) {
      window.location.href = 'index.html';
      return null;
    }
    return user;
  },

  // Çıkış yap
  logout() {
    StorageManager.logout();
    window.location.href = 'index.html';
  }
};