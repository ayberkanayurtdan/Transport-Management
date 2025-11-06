// storage.js - localStorage Yönetim Sistemi

const StorageManager = {
  // localStorage key isimleri
  KEYS: {
    SHIPMENTS: 'shipments',
    CONTAINERS: 'containers',
    FLEET: 'fleet',
    INVENTORY: 'inventory',
    FINANCIAL: 'financial',
    DISTANCES: 'distances',
    USERS: 'users',
    CURRENT_USER: 'currentUser'
  },

  // İlk yükleme - JSON dosyalarından veri çek ve localStorage'a kaydet
  async initialize() {
    try {
      // Eğer localStorage'da veri varsa, yeniden yükleme
      if (this.get(this.KEYS.SHIPMENTS)) {
        console.log('Data already exists in localStorage');
        return;
      }

      // JSON dosyalarını yükle
      const dataFiles = [
        { key: this.KEYS.SHIPMENTS, file: 'data/shipments.json' },
        { key: this.KEYS.CONTAINERS, file: 'data/containers.json' },
        { key: this.KEYS.FLEET, file: 'data/fleet.json' },
        { key: this.KEYS.INVENTORY, file: 'data/inventory.json' },
        { key: this.KEYS.FINANCIAL, file: 'data/financial.json' },
        { key: this.KEYS.DISTANCES, file: 'data/distances.json' },
        { key: this.KEYS.USERS, file: 'data/users.json' }
      ];

      for (const { key, file } of dataFiles) {
        const response = await fetch(file);
        const data = await response.json();
        this.set(key, data);
      }

      console.log('All data loaded successfully!');
    } catch (error) {
      console.error('Error loading data:', error);
    }
  },

  // Veri kaydetme
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Error saving ${key}:`, error);
      return false;
    }
  },

  // Veri okuma
  get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error(`Error reading ${key}:`, error);
      return null;
    }
  },

  // Veri silme
  remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Error removing ${key}:`, error);
      return false;
    }
  },

  // Tüm verileri temizle
  clearAll() {
    try {
      localStorage.clear();
      console.log('All data cleared!');
      return true;
    } catch (error) {
      console.error('Error clearing data:', error);
      return false;
    }
  },

  // ====== SHIPMENTS İŞLEMLERİ ======
  
  getShipments() {
    const data = this.get(this.KEYS.SHIPMENTS);
    return data ? data.shipments : [];
  },

  addShipment(shipment) {
    const data = this.get(this.KEYS.SHIPMENTS) || { shipments: [] };
    
    // Yeni ID oluştur
    const lastId = data.shipments.length > 0 
      ? Math.max(...data.shipments.map(s => parseInt(s.id.replace('SHP', '')))) 
      : 0;
    
    shipment.id = `SHP${String(lastId + 1).padStart(3, '0')}`;
    shipment.createdDate = new Date().toISOString();
    shipment.status = 'Pending';
    
    data.shipments.push(shipment);
    return this.set(this.KEYS.SHIPMENTS, data) ? shipment : null;
  },

  updateShipment(id, updates) {
    const data = this.get(this.KEYS.SHIPMENTS);
    if (!data) return false;

    const index = data.shipments.findIndex(s => s.id === id);
    if (index === -1) return false;

    data.shipments[index] = { ...data.shipments[index], ...updates };
    return this.set(this.KEYS.SHIPMENTS, data);
  },

  deleteShipment(id) {
    const data = this.get(this.KEYS.SHIPMENTS);
    if (!data) return false;

    data.shipments = data.shipments.filter(s => s.id !== id);
    return this.set(this.KEYS.SHIPMENTS, data);
  },

  // ====== CONTAINERS İŞLEMLERİ ======
  
  getContainers() {
    const data = this.get(this.KEYS.CONTAINERS);
    return data || { containerTypes: {}, activeContainers: [] };
  },

  getActiveContainers() {
    const data = this.getContainers();
    return data.activeContainers || [];
  },

  addContainer(container) {
    const data = this.getContainers();
    
    // Yeni ID oluştur
    const lastId = data.activeContainers.length > 0 
      ? Math.max(...data.activeContainers.map(c => parseInt(c.id.replace('CNT', '')))) 
      : 0;
    
    container.id = `CNT${String(lastId + 1).padStart(3, '0')}`;
    container.createdDate = new Date().toISOString();
    
    data.activeContainers.push(container);
    return this.set(this.KEYS.CONTAINERS, data) ? container : null;
  },

  updateContainer(id, updates) {
    const data = this.getContainers();
    const index = data.activeContainers.findIndex(c => c.id === id);
    if (index === -1) return false;

    data.activeContainers[index] = { ...data.activeContainers[index], ...updates };
    return this.set(this.KEYS.CONTAINERS, data);
  },

  // ====== USERS İŞLEMLERİ ======
  
  getUsers() {
    const data = this.get(this.KEYS.USERS);
    return data ? data.users : [];
  },

  getUserByUsername(username) {
    const users = this.getUsers();
    return users.find(u => u.username === username);
  },

  // Giriş yapan kullanıcıyı kaydet
  setCurrentUser(user) {
    return this.set(this.KEYS.CURRENT_USER, user);
  },

  // Giriş yapan kullanıcıyı al
  getCurrentUser() {
    return this.get(this.KEYS.CURRENT_USER);
  },

  // Çıkış yap
  logout() {
    return this.remove(this.KEYS.CURRENT_USER);
  },

  // ====== DISTANCES İŞLEMLERİ ======
  
  getDistances() {
    const data = this.get(this.KEYS.DISTANCES);
    return data ? data.distances : {};
  },

  getDistance(country) {
    const distances = this.getDistances();
    return distances[country] || 0;
  },

  // ====== FINANCIAL İŞLEMLERİ ======
  
  getFinancialData() {
    return this.get(this.KEYS.FINANCIAL);
  },

  updateFinancialData(updates) {
    const data = this.getFinancialData();
    const updated = { ...data, ...updates };
    return this.set(this.KEYS.FINANCIAL, updated);
  },

  // ====== INVENTORY İŞLEMLERİ ======
  
  getInventoryStats() {
    return this.get(this.KEYS.INVENTORY);
  },

  updateInventoryStats(updates) {
    const data = this.getInventoryStats();
    const updated = { ...data, ...updates };
    return this.set(this.KEYS.INVENTORY, updated);
  },

  // Envanterden stok düş (gönderi yüklendiğinde)
  decreaseInventory(temperatureType, weight) {
    const inventory = this.getInventoryStats();
    if (!inventory || !inventory.inventory || !inventory.inventory[temperatureType]) {
      return false;
    }

    const typeInventory = inventory.inventory[temperatureType];
    const newStock = Math.max(0, (typeInventory.currentStock || 0) - weight);
    
    // Stok durumunu güncelle
    const status = newStock < typeInventory.minStock ? 'Low' : 'OK';
    
    inventory.inventory[temperatureType] = {
      ...typeInventory,
      currentStock: newStock,
      status: status
    };

    return this.set(this.KEYS.INVENTORY, inventory);
  },

  // ====== FLEET İŞLEMLERİ ======
  
  getFleetData() {
    return this.get(this.KEYS.FLEET);
  },

  updateFleetData(updates) {
    const data = this.getFleetData();
    const updated = { ...data, ...updates };
    return this.set(this.KEYS.FLEET, updated);
  }
};

// Sayfa yüklendiğinde verileri initialize et
document.addEventListener('DOMContentLoaded', async () => {
  await StorageManager.initialize();
});