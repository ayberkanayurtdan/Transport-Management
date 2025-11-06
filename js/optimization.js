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

    // Gönderileri ID bazında hızlı erişim için sakla
    this._shipmentMap = new Map(shipments.map(shipment => [shipment.id, shipment]));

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

  // Belirli boyuttaki konteynerlere (ülke bazında) yerleştir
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

    // Gönderileri hedef ülkeye göre grupla
    const shipmentsByCountry = shipments.reduce((acc, shipment) => {
      const country = shipment?.destination?.country || 'Unknown';
      if (!acc[country]) {
        acc[country] = [];
      }
      acc[country].push(shipment);
      return acc;
    }, {});

    const aggregatedResult = {
      containers: [],
      totalShipments: 0,
      totalWeight: 0,
      averageUtilization: 0,
      unassignedShipments: []
    };

    Object.entries(shipmentsByCountry).forEach(([country, countryShipments]) => {
      const countryResult = this.packShipmentsByCountry(countryShipments, size, temperatureType, country);
      aggregatedResult.containers.push(...countryResult.containers);
      aggregatedResult.totalShipments += countryResult.totalShipments;
      aggregatedResult.unassignedShipments.push(...countryResult.unassignedShipments);
    });

    const totalWeight = aggregatedResult.containers.reduce((sum, container) => sum + container.currentLoad, 0);
    const averageUtilization = aggregatedResult.containers.length > 0
      ? Math.round(
          aggregatedResult.containers.reduce((sum, container) => sum + container.utilizationRate, 0) /
          aggregatedResult.containers.length
        )
      : 0;

    aggregatedResult.totalWeight = totalWeight;
    aggregatedResult.averageUtilization = averageUtilization;

    return aggregatedResult;
  },

  // Ülke bazındaki gönderileri paketle
  packShipmentsByCountry(shipments, size, temperatureType, country) {
    if (!shipments || shipments.length === 0) {
      return {
        containers: [],
        totalShipments: 0,
        totalWeight: 0,
        averageUtilization: 0,
        unassignedShipments: []
      };
    }

    const capacity = this.containerCapacities[size];
    const unassignedShipments = [];
    const distanceFromDataset = StorageManager.getDistance(country);
    const shipmentsMap = this._shipmentMap || new Map(StorageManager.getShipments().map(s => [s.id, s]));

    // Aynı ülkeye giden uygun mevcut konteynerleri bul
    const existingContainers = StorageManager.getActiveContainers()
      .filter(container => this.isContainerEligible(container, size, temperatureType, country, shipmentsMap))
      .map(container => this.cloneExistingContainer(container, country, distanceFromDataset, shipmentsMap));

    const containers = [...existingContainers];

    // First-Fit Decreasing: Ağırlığa göre büyükten küçüğe sırala
    const sortedShipments = [...shipments].sort((a, b) => b.weight - a.weight);

    sortedShipments.forEach((shipment, index) => {
      if (shipment.weight > capacity) {
        unassignedShipments.push(shipment);
        return;
      }

      const containerDistance = distanceFromDataset || shipment.distance || 0;

      let placed = false;
      for (let container of containers) {
        if (container.remainingCapacity >= shipment.weight) {
          container.newShipments.push(shipment);
          container.currentLoad += shipment.weight;
          container.remainingCapacity -= shipment.weight;
          container.utilizationRate = Math.round((container.currentLoad / container.capacity) * 100);
          container.updated = !container.isNew;
          container.destinationCountry = country;
          container.distance = container.distance || containerDistance;
          placed = true;
          break;
        }
      }

      if (!placed) {
        const newContainer = {
          id: `CNT-TEMP-${Date.now()}-${containers.length}-${index}`,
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
          isNew: true,
          destinationCountry: country,
          distance: containerDistance,
          transportMode: null
        };
        containers.push(newContainer);
      }
    });

    const totalWeight = containers.reduce((sum, c) => sum + c.currentLoad, 0);
    const avgUtilization = containers.length > 0
      ? Math.round(containers.reduce((sum, c) => sum + c.utilizationRate, 0) / containers.length)
      : 0;

    return {
      containers,
      totalShipments: shipments.length - unassignedShipments.length,
      totalWeight,
      averageUtilization: avgUtilization,
      unassignedShipments
    };
  },

  // Mevcut konteyner uygun mu?
  isContainerEligible(container, size, temperatureType, country, shipmentsMap) {
    if (container.size !== size || container.temperatureType !== temperatureType) {
      return false;
    }

    if (container.status !== 'Ready' || container.remainingCapacity <= 0) {
      return false;
    }

    const resolvedCountry = this.resolveContainerCountry(container, shipmentsMap);

    if (resolvedCountry && resolvedCountry !== country) {
      return false;
    }

    // Eğer gönderiler farklı ülkelerden oluşuyorsa bu konteyner kullanılmaz
    if (!resolvedCountry && Array.isArray(container.shipments) && container.shipments.length > 0) {
      return false;
    }

    return true;
  },

  // Mevcut konteyneri klonla ve gerekli bilgileri ekle
  cloneExistingContainer(container, country, distanceFromDataset, shipmentsMap) {
    const resolvedCountry = this.resolveContainerCountry(container, shipmentsMap) || country;
    const inferredMode = this.inferTransportMode(container);
    const distance = container.distance || distanceFromDataset || StorageManager.getDistance(resolvedCountry) || 0;

    return {
      ...container,
      shipments: Array.isArray(container.shipments) ? [...container.shipments] : [],
      newShipments: [],
      destinationCountry: resolvedCountry,
      distance,
      transportMode: container.transportMode || inferredMode || null,
      updated: false
    };
  },

  // Konteynerin ülkesini gönderilerden tespit et
  resolveContainerCountry(container, shipmentsMap) {
    if (container.destinationCountry) {
      return container.destinationCountry;
    }

    const shipmentIds = Array.isArray(container.shipments) ? container.shipments : [];
    if (shipmentIds.length === 0) {
      return null;
    }

    const countries = new Set();
    shipmentIds.forEach(id => {
      const shipment = shipmentsMap.get(id);
      if (shipment?.destination?.country) {
        countries.add(shipment.destination.country);
      }
    });

    if (countries.size === 1) {
      return [...countries][0];
    }

    return null;
  },

  // Konteyner için taşıma modunu tahmin et
  inferTransportMode(container) {
    if (container.transportMode) {
      return container.transportMode;
    }

    if (container.assignedVehicle) {
      if (container.assignedVehicle.startsWith('S')) {
        return 'Sea';
      }
      if (container.assignedVehicle.startsWith('T')) {
        return 'Road';
      }
    }

    return null;
  },

  // Optimizasyon sonuçlarını kaydet
  saveOptimizationResults(results) {
    const allContainers = [
      ...results.Cold.containers,
      ...results.Normal.containers,
      ...results.Hot.containers
    ];

    const newContainers = allContainers.filter(container => container.isNew);
    if (newContainers.length > 0) {
      this.assignTransportModes(newContainers);
    }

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
          assignedVehicle: null,
          destinationCountry: container.destinationCountry,
          distance: container.distance || StorageManager.getDistance(container.destinationCountry),
          transportMode: container.transportMode || 'Sea'
        });

        // Gönderileri güncelle
        if (savedContainer) {
          container.newShipments.forEach(shipment => {
            StorageManager.updateShipment(shipment.id, {
              containerId: savedContainer.id,
              status: 'Ready',
              distance: savedContainer.distance,
              transportMode: savedContainer.transportMode
            });
            
            // Envanterden stok düş
            StorageManager.decreaseInventory(shipment.temperatureType, shipment.weight);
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
          shipments: allShipmentIds,
          destinationCountry: container.destinationCountry,
          distance: container.distance || StorageManager.getDistance(container.destinationCountry),
          transportMode: container.transportMode || this.inferTransportMode(container)
        });

        // Sadece yeni eklenen gönderileri güncelle
        container.newShipments.forEach(shipment => {
          StorageManager.updateShipment(shipment.id, {
            containerId: container.id,
            status: 'Ready',
            distance: container.distance || StorageManager.getDistance(container.destinationCountry),
            transportMode: container.transportMode || this.inferTransportMode(container)
          });
          
          // Envanterden stok düş
          StorageManager.decreaseInventory(shipment.temperatureType, shipment.weight);
        });
      }
    });
  },

  // Yeni konteynerler için taşıma modu ata (%70 deniz, %30 kara)
  assignTransportModes(newContainers) {
    if (!newContainers || newContainers.length === 0) {
      return;
    }

    const activeContainers = StorageManager.getActiveContainers();
    const existingSea = activeContainers.filter(container => (container.transportMode || this.inferTransportMode(container)) === 'Sea').length;
    const existingRoad = activeContainers.filter(container => (container.transportMode || this.inferTransportMode(container)) === 'Road').length;

    const totalAfter = activeContainers.length + newContainers.length;
    const targetSea = Math.round(totalAfter * 0.7);
    const targetRoad = totalAfter - targetSea;

    let seaAssigned = 0;
    let roadAssigned = 0;

    let seaToAssign = Math.max(0, targetSea - existingSea);
    let roadToAssign = Math.max(0, targetRoad - existingRoad);

    newContainers.forEach((container, index) => {
      if (seaToAssign > 0) {
        container.transportMode = 'Sea';
        seaToAssign--;
        seaAssigned++;
        return;
      }

      if (roadToAssign > 0) {
        container.transportMode = 'Road';
        roadToAssign--;
        roadAssigned++;
        return;
      }

      const currentSea = existingSea + seaAssigned;
      const currentRoad = existingRoad + roadAssigned;
      const totalAssigned = currentSea + currentRoad;

      if (totalAssigned === 0) {
        container.transportMode = index / newContainers.length < 0.7 ? 'Sea' : 'Road';
      } else {
        const projectedSeaIfSea = (currentSea + 1) / (totalAssigned + 1);
        const projectedSeaIfRoad = currentSea / (totalAssigned + 1);
        const seaDiff = Math.abs(0.7 - projectedSeaIfSea);
        const roadDiff = Math.abs(0.7 - projectedSeaIfRoad);
        container.transportMode = seaDiff <= roadDiff ? 'Sea' : 'Road';
      }

      if (container.transportMode === 'Sea') {
        seaAssigned++;
      } else {
        container.transportMode = 'Road';
        roadAssigned++;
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