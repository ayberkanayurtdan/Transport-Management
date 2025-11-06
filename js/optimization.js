// optimization.js - Konteyner Optimizasyon Algoritması

const ContainerOptimization = {
  // Konteyner kapasiteleri
  containerCapacities: {
    'Small': 2000,
    'Medium': 5000,
    'Large': 10000
  },

  // Ana optimizasyon fonksiyonu
  optimizeContainers() {
    const shipments = StorageManager.getShipments();
    const containers = StorageManager.getContainers();

    // Sadece Pending durumundaki gönderileri al
    const pendingShipments = shipments.filter(s => s.status === 'Pending' && !s.containerId);

    if (pendingShipments.length === 0) {
      return {
        success: false,
        message: 'Optimize edilecek bekleyen gönderi yok!',
        results: null
      };
    }

    // Sıcaklık tiplerine göre grupla
    const grouped = this.groupByTemperature(pendingShipments);

    const results = {
      Cold: this.optimizeByType(grouped.Cold, 'Cold'),
      Normal: this.optimizeByType(grouped.Normal, 'Normal'),
      Hot: this.optimizeByType(grouped.Hot, 'Hot')
    };

    // Sonuçları kaydet
    this.saveOptimizationResults(results);

    return {
      success: true,
      message: 'Optimizasyon başarıyla tamamlandı!',
      results: results
    };
  },

  // Sıcaklık tiplerine göre grupla
  groupByTemperature(shipments) {
    return {
      Cold: shipments.filter(s => s.temperatureType === 'Cold'),
      Normal: shipments.filter(s => s.temperatureType === 'Normal'),
      Hot: shipments.filter(s => s.temperatureType === 'Hot')
    };
  },

  // Belirli bir tip için optimizasyon
  optimizeByType(shipments, temperatureType) {
    if (shipments.length === 0) {
      return {
        containers: [],
        totalShipments: 0,
        totalWeight: 0,
        averageUtilization: 0
      };
    }

    // Konteyner boyutuna göre grupla
    const bySize = {
      Small: shipments.filter(s => s.containerSize === 'Small'),
      Medium: shipments.filter(s => s.containerSize === 'Medium'),
      Large: shipments.filter(s => s.containerSize === 'Large')
    };

    // Her boyut için ayrı ayrı optimize et
    const smallResult = this.packContainers(bySize.Small, 'Small', temperatureType);
    const mediumResult = this.packContainers(bySize.Medium, 'Medium', temperatureType);
    const largeResult = this.packContainers(bySize.Large, 'Large', temperatureType);

    // Tüm sonuçları birleştir
    const allContainers = [
      ...smallResult.containers,
      ...mediumResult.containers,
      ...largeResult.containers
    ];

    const totalShipments = smallResult.totalShipments + mediumResult.totalShipments + largeResult.totalShipments;
    const totalWeight = smallResult.totalWeight + mediumResult.totalWeight + largeResult.totalWeight;
    const avgUtilization = allContainers.length > 0
      ? Math.round(allContainers.reduce((sum, c) => sum + c.utilizationRate, 0) / allContainers.length)
      : 0;

    return {
      containers: allContainers,
      totalShipments: totalShipments,
      totalWeight: totalWeight,
      averageUtilization: avgUtilization
    };
  },

  // Belirli boyuttaki konteynerlere yerleştir
  packContainers(shipments, size, temperatureType) {
    if (shipments.length === 0) {
      return {
        containers: [],
        totalShipments: 0,
        totalWeight: 0,
        averageUtilization: 0,
        unassignedShipments: []
      };
    }

    const capacity = this.containerCapacities[size];
    
    // Mevcut konteynerlerden uygun olanları al (aynı boyut ve tip, Ready durumunda)
    const existingContainers = StorageManager.getActiveContainers()
      .filter(c => 
        c.size === size && 
        c.temperatureType === temperatureType && 
        c.status === 'Ready' &&
        c.remainingCapacity > 0
      )
      .map(c => ({
        ...c,
        shipments: Array.isArray(c.shipments) ? [...c.shipments] : [], // Shipments array'ini kopyala
        newShipments: [] // Yeni eklenen gönderileri ayrı tut
      }));
    
    const containers = [...existingContainers]; // Mevcut konteynerleri kullan
    const unassignedShipments = [];

    // First-Fit Decreasing: Ağırlığa göre büyükten küçüğe sırala
    const sortedShipments = [...shipments].sort((a, b) => b.weight - a.weight);

    sortedShipments.forEach(shipment => {
      // Eğer gönderi kapasiteden büyükse, atlanamaz
      if (shipment.weight > capacity) {
        unassignedShipments.push(shipment);
        return;
      }

      // Mevcut konteynerlerde yer ara (First-Fit)
      let placed = false;
      for (let container of containers) {
        if (container.remainingCapacity >= shipment.weight) {
          // Yeni gönderiyi ayrı array'e ekle
          container.newShipments.push(shipment);
          
          container.currentLoad += shipment.weight;
          container.remainingCapacity -= shipment.weight;
          container.utilizationRate = Math.round((container.currentLoad / container.capacity) * 100);
          container.updated = true; // Güncellendi işareti
          placed = true;
          break;
        }
      }

      // Yer bulunamadıysa yeni konteyner oluştur
      if (!placed) {
        const newContainer = {
          id: `CNT-TEMP-${Date.now()}-${containers.length}`,
          containerType: `${size}-${temperatureType}`,
          size: size,
          temperatureType: temperatureType,
          capacity: capacity,
          currentLoad: shipment.weight,
          remainingCapacity: capacity - shipment.weight,
          utilizationRate: Math.round((shipment.weight / capacity) * 100),
          status: 'Ready',
          shipments: [],
          newShipments: [shipment],
          assignedVehicle: null,
          createdDate: new Date().toISOString(),
          isNew: true // Yeni konteyner işareti
        };
        containers.push(newContainer);
      }
    });

    // İstatistikleri hesapla
    const totalWeight = containers.reduce((sum, c) => sum + c.currentLoad, 0);
    const avgUtilization = containers.length > 0
      ? Math.round(containers.reduce((sum, c) => sum + c.utilizationRate, 0) / containers.length)
      : 0;

    return {
      containers: containers,
      totalShipments: shipments.length - unassignedShipments.length,
      totalWeight: totalWeight,
      averageUtilization: avgUtilization,
      unassignedShipments: unassignedShipments
    };
  },

  // Optimizasyon sonuçlarını kaydet
  saveOptimizationResults(results) {
    const allContainers = [
      ...results.Cold.containers,
      ...results.Normal.containers,
      ...results.Hot.containers
    ];

    // Her konteyneri kaydet veya güncelle
    allContainers.forEach(container => {
      if (container.isNew) {
        // Yeni konteyner - kaydet
        const savedContainer = StorageManager.addContainer({
          containerType: container.containerType,
          size: container.size,
          temperatureType: container.temperatureType,
          capacity: container.capacity,
          currentLoad: container.currentLoad,
          remainingCapacity: container.remainingCapacity,
          utilizationRate: container.utilizationRate,
          status: 'Ready',
          shipments: container.newShipments.map(s => s.id),
          assignedVehicle: null
        });

        // Gönderileri güncelle
        if (savedContainer) {
          container.newShipments.forEach(shipment => {
            StorageManager.updateShipment(shipment.id, {
              containerId: savedContainer.id,
              status: 'Ready'
            });
          });
        }
      } else if (container.updated) {
        // Mevcut konteyner güncellendi
        // Eski shipment ID'lerini koru, yenileri ekle
        const oldShipmentIds = container.shipments; // Eski ID'ler
        const newShipmentIds = container.newShipments.map(s => s.id); // Yeni ID'ler
        const allShipmentIds = [...oldShipmentIds, ...newShipmentIds]; // Birleştir

        StorageManager.updateContainer(container.id, {
          currentLoad: container.currentLoad,
          remainingCapacity: container.remainingCapacity,
          utilizationRate: container.utilizationRate,
          shipments: allShipmentIds
        });

        // Sadece yeni eklenen gönderileri güncelle
        container.newShipments.forEach(shipment => {
          StorageManager.updateShipment(shipment.id, {
            containerId: container.id,
            status: 'Ready'
          });
        });
      }
    });
  },

  // Optimizasyon istatistikleri
  getOptimizationStats() {
    const containers = StorageManager.getActiveContainers();
    const shipments = StorageManager.getShipments();

    const stats = {
      totalContainers: containers.length,
      readyContainers: containers.filter(c => c.status === 'Ready').length,
      inTransitContainers: containers.filter(c => c.status === 'In Transit').length,
      averageUtilization: 0,
      byType: {
        Cold: this.getTypeStats(containers, 'Cold'),
        Normal: this.getTypeStats(containers, 'Normal'),
        Hot: this.getTypeStats(containers, 'Hot')
      }
    };

    // Ortalama kullanım oranı
    if (containers.length > 0) {
      stats.averageUtilization = Math.round(
        containers.reduce((sum, c) => sum + c.utilizationRate, 0) / containers.length
      );
    }

    return stats;
  },

  // Tip bazlı istatistikler
  getTypeStats(containers, type) {
    const typeContainers = containers.filter(c => c.temperatureType === type);
    const totalCapacity = typeContainers.reduce((sum, c) => sum + c.capacity, 0);
    const totalLoad = typeContainers.reduce((sum, c) => sum + c.currentLoad, 0);

    return {
      count: typeContainers.length,
      totalCapacity: totalCapacity,
      totalLoad: totalLoad,
      utilizationRate: totalCapacity > 0 ? Math.round((totalLoad / totalCapacity) * 100) : 0
    };
  }
};