import { useState, useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

function MapForecast({ balanceData, filters, districtsData }) {
  const [filteredData, setFilteredData] = useState([])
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
    })

    return () => {
      if (map.current) {
        map.current.remove()
        map.current = null
      }
    }
  }, [districtsData])

  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return

    // Удаляем старый слой прогноза, если он существует
    if (map.current.getLayer('forecast-circles')) {
      map.current.removeLayer('forecast-circles')
    }
    if (map.current.getSource('forecast')) {
      map.current.removeSource('forecast')
    }

    // Добавляем новый слой прогноза
    if (filteredData.length > 0) {
      map.current.addSource('forecast', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: filteredData.map(item => ({
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [item.geometry.coordinates[0], item.geometry.coordinates[1]]
            },
            properties: {
              ...item.properties,
              color: getStatusColor(item),
              radius: getStatusRadius(item),
              statusText: getStatusText(item)
            }
          }))
        }
      })

      map.current.addLayer({
        id: 'forecast-circles',
        type: 'circle',
        source: 'forecast',
        paint: {
          'circle-radius': ['get', 'radius'],
          'circle-color': ['get', 'color'],
          'circle-stroke-color': ['get', 'color'],
          'circle-stroke-width': 2,
          'circle-opacity': 0.7
        }
      })

      // Добавляем обработчик клика
      map.current.on('click', 'forecast-circles', (e) => {
        const coordinates = e.features[0].geometry.coordinates.slice()
        const properties = e.features[0].properties

        // Создаем попап
        const popup = new maplibregl.Popup()
          .setLngLat(coordinates)
          .setHTML(`
            <div class="popup-content">
              <h4>${properties.school_name || 'Школа'}</h4>
              <p><strong>Статус:</strong> ${properties.statusText}</p>
              <p><strong>Район:</strong> ${properties.district}</p>
              <p><strong>Год:</strong> ${filters.year}</p>
              ${properties.capacity ? `<p><strong>Вместимость:</strong> ${properties.capacity} мест</p>` : ''}
              ${properties.students ? `<p><strong>Учеников:</strong> ${properties.students}</p>` : ''}
            </div>
          `)

        map.current.getCanvas().style.cursor = 'pointer'
        popup.addTo(map.current)
      })

      // Изменяем курсор при наведении
      map.current.on('mouseenter', 'forecast-circles', () => {
        map.current.getCanvas().style.cursor = 'pointer'
      })

      map.current.on('mouseleave', 'forecast-circles', () => {
        map.current.getCanvas().style.cursor = ''
      })
    }
  }, [filteredData, filters.year])

  return (
    <div className="map-container">
      <h3>Карта прогноза загруженности ({filters.year})</h3>
      <div className="map-wrapper">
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
