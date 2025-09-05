import { useState, useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

function MapForecast({ balanceData, schoolsData, filters, districtsData }) {
  const [filteredData, setFilteredData] = useState([])
  const [filteredSchools, setFilteredSchools] = useState([])
  const [mode, setMode] = useState('polygons') // 'polygons' | 'schools'
  const mapContainer = useRef(null)
  const map = useRef(null)

  useEffect(() => {
    const filtered = balanceData.filter(item => {
      // Фильтр по району
      const matchesDistrict = filters.district === 'Все районы' ||
        item.properties.district === filters.district

      return matchesDistrict
    })

    setFilteredData(filtered)
  }, [balanceData, filters])

  useEffect(() => {
    // Фильтр школ по тем же правилам, что и на главной карте
    const fs = schoolsData.filter(school => {
      const matchesDistrict = filters.district === 'Все районы' ||
        school.properties.district === filters.district

      const matchesSearch = !filters.searchSchool ||
        (school.properties.organization_name || '')
          .toLowerCase()
          .includes(String(filters.searchSchool).toLowerCase())

      const isGov = !school.properties.is_private
      const isComfort = school.properties.education_type === 'комфортная школа'
      const isPrivate = school.properties.is_private
      const matchesCategories =
        (filters.categories?.gov && isGov) ||
        (filters.categories?.comfort && isComfort) ||
        (filters.categories?.private && isPrivate)

      return matchesDistrict && matchesSearch && matchesCategories
    })
    setFilteredSchools(fs)
  }, [schoolsData, filters])

  const getStatusColor = (item) => {
    const year = filters.year
    const deficit = item.properties[`deficit_${year}`] || item.properties.deficit || 0
    const surplus = item.properties[`surplus_${year}`] || item.properties.surplus || 0

    if (deficit > 0) return '#EF4444' // Красный для дефицита
    if (surplus > 0) return '#10B981' // Зеленый для профицита
    return '#3B82F6' // Синий для сбалансированных
  }

  const getStatusRadius = (item) => {
    const year = filters.year
    const deficit = item.properties[`deficit_${year}`] || item.properties.deficit || 0
    const surplus = item.properties[`surplus_${year}`] || item.properties.surplus || 0

    const value = Math.max(deficit, surplus)
    if (value > 100) return 24
    if (value > 50) return 16
    if (value > 20) return 12
    return 8
  }

  const getStatusText = (item) => {
    const year = filters.year
    const deficit = item.properties[`deficit_${year}`] || item.properties.deficit || 0
    const surplus = item.properties[`surplus_${year}`] || item.properties.surplus || 0

    if (deficit > 0) return `Дефицит: ${deficit} мест`
    if (surplus > 0) return `Профицит: ${surplus} мест`
    return 'Сбалансированная загрузка'
  }

  useEffect(() => {
    if (map.current) return // Инициализируем карту только один раз

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      center: [76.889709, 43.238949],
      zoom: 11
    })

    map.current.on('load', () => {
      // Добавляем слой районов
      if (districtsData.length > 0) {
        map.current.addSource('districts', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: districtsData.map(district => ({
              type: 'Feature',
              geometry: district.geometry,
              properties: {
                name: district.properties.name_ru,
                ...district.properties
              }
            }))
          }
        })

        // Заполнение районов
        map.current.addLayer({
          id: 'districts-fill',
          type: 'fill',
          source: 'districts',
          paint: {
            'fill-color': '#f3f4f6',
            'fill-opacity': 0.3
          }
        })

        // Границы районов
        map.current.addLayer({
          id: 'districts-border',
          type: 'line',
          source: 'districts',
          paint: {
            'line-color': '#6b7280',
            'line-width': 1
          }
        })

        // Подписи районов
        map.current.addLayer({
          id: 'districts-labels',
          type: 'symbol',
          source: 'districts',
          layout: {
            'text-field': ['get', 'name'],
            'text-font': ['Open Sans Regular'],
            'text-size': 12,
            'text-anchor': 'center',
            'text-allow-overlap': false,
            'text-ignore-placement': false
          },
          paint: {
            'text-color': '#374151',
            'text-halo-color': '#ffffff',
            'text-halo-width': 1
          }
        })
      }

      // Добавляем слой прогноза сразу при загрузке карты
      if (balanceData.length > 0) {
        addForecastLayer(balanceData)
      }
    })

    return () => {
      if (map.current) {
        map.current.remove()
        map.current = null
      }
    }
  }, [districtsData, balanceData])

  const addForecastLayer = (data) => {
    if (!map.current || !map.current.isStyleLoaded()) return

    // Очистка предыдущих слоев
    ;['forecast-circles','forecast-polygons','schools-forecast'].forEach(id => {
      if (map.current.getLayer(id)) map.current.removeLayer(id)
    })
    ;['forecast','forecast-polygons','schools-forecast'].forEach(id => {
      if (map.current.getSource(id)) map.current.removeSource(id)
    })

    if (mode === 'polygons') {
      // Полигональный слой из balance_enriched (предполагаем Polygon/MultiPolygon)
      const asPolygons = data.filter(f => f.geometry && (f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon'))
      map.current.addSource('forecast-polygons', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: asPolygons.map(item => ({
          type: 'Feature',
          geometry: item.geometry,
          properties: {
            ...item.properties,
            color: getStatusColor(item),
            statusText: getStatusText(item)
          }
        })) }
      })
      map.current.addLayer({
        id: 'forecast-polygons',
        type: 'fill',
        source: 'forecast-polygons',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': 0.35
        }
      })
    } else {
      // Точки школ из schools_enriched
      map.current.addSource('schools-forecast', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: filteredSchools.map(s => ({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [s.geometry.coordinates[0], s.geometry.coordinates[1]] },
            properties: {
              ...s.properties,
              color: s.properties.is_private ? '#3B82F6' : (s.properties.education_type === 'комфортная школа' ? '#F59E0B' : '#10B981'),
              radius: 8
            }
          }))
        }
      })
      map.current.addLayer({
        id: 'schools-forecast',
        type: 'circle',
        source: 'schools-forecast',
        paint: {
          'circle-radius': ['get', 'radius'],
          'circle-color': ['get', 'color'],
          'circle-stroke-color': ['get', 'color'],
          'circle-stroke-width': 2,
          'circle-opacity': 0.8
        }
      })
    }
  }

  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return

    // Обновляем слой в зависимости от режима
    addForecastLayer(filteredData)
  }, [filteredData, filteredSchools, filters.year, mode])

  return (
    <div className="map-container">
      <h3>Карта прогноза загруженности ({filters.year})</h3>
      <div className="map-wrapper">
        <div style={{ display: 'flex', gap: '8px', padding: '8px', borderBottom: '1px solid #e5e7eb', background: '#fafafa' }}>
          <button className="nav-button" onClick={() => setMode('polygons')} style={{ backgroundColor: mode==='polygons' ? '#1d4ed8' : '#3b82f6' }}>Полигоны</button>
          <button className="nav-button" onClick={() => setMode('schools')} style={{ backgroundColor: mode==='schools' ? '#1d4ed8' : '#3b82f6' }}>Школы</button>
        </div>
        <div ref={mapContainer} style={{ height: '500px', width: '100%' }} />
      </div>

      <div className="map-legend">
        <h4>Легенда прогноза</h4>
        <div className="legend-items">
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#EF4444' }}></div>
            <span>Дефицит мест</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#10B981' }}></div>
            <span>Профицит мест</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#3B82F6' }}></div>
            <span>Сбалансированная загрузка</span>
          </div>
        </div>
        <p className="legend-note">Размер круга зависит от величины дефицита/профицита</p>
      </div>
    </div>
  )
}

export default MapForecast
