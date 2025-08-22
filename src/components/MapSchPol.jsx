import { useState, useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

function MapSchPol({ schoolsData, filters, districtsData }) {
  const [filteredSchools, setFilteredSchools] = useState([])
  const [popupInfo, setPopupInfo] = useState(null)
  const mapContainer = useRef(null)
  const map = useRef(null)

  useEffect(() => {
    const filtered = schoolsData.filter(school => {
      // Фильтр по району
      const matchesDistrict = filters.district === 'Все районы' || 
        school.properties.district === filters.district

      // Фильтр по поиску
      const matchesSearch = !filters.searchSchool || 
        school.properties.organization_name.toLowerCase().includes(filters.searchSchool.toLowerCase())

      // Фильтр по категориям
      const isGov = !school.properties.is_private
      const isComfort = school.properties.education_type === 'комфортная школа'
      const isPrivate = school.properties.is_private

      const matchesCategories = 
        (filters.categories.gov && isGov) ||
        (filters.categories.comfort && isComfort) ||
        (filters.categories.private && isPrivate)

      return matchesDistrict && matchesSearch && matchesCategories
    })

    setFilteredSchools(filtered)
  }, [schoolsData, filters])

  const getSchoolColor = (school) => {
    if (school.properties.is_private) return '#3B82F6' // Синий для частных
    if (school.properties.education_type === 'комфортная школа') return '#F59E0B' // Оранжевый для комфортных
    return '#10B981' // Зеленый для государственных
  }

  const getSchoolRadius = (school) => {
    // Используем circle_radius из данных, если доступен
    const circleRadius = school.properties.circle_radius
    if (circleRadius && circleRadius > 0) {
      return Math.max(circleRadius * 2, 4) // Минимальный размер 4
    }
    
    // Fallback на рейтинг, если circle_radius недоступен
    const rating = school.properties.rating || 0
    if (rating >= 4.5) return 16
    if (rating >= 4.0) return 12
    if (rating >= 3.5) return 10
    return 8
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

    // Удаляем старый слой школ, если он существует
    if (map.current.getLayer('schools-circles')) {
      map.current.removeLayer('schools-circles')
    }
    if (map.current.getSource('schools')) {
      map.current.removeSource('schools')
    }

    // Добавляем новый слой школ
    if (filteredSchools.length > 0) {
      map.current.addSource('schools', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: filteredSchools.map(school => ({
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [school.geometry.coordinates[0], school.geometry.coordinates[1]]
            },
            properties: {
              ...school.properties,
              color: getSchoolColor(school),
              radius: getSchoolRadius(school)
            }
          }))
        }
      })

      map.current.addLayer({
        id: 'schools-circles',
        type: 'circle',
        source: 'schools',
        paint: {
          'circle-radius': ['get', 'radius'],
          'circle-color': ['get', 'color'],
          'circle-stroke-color': ['get', 'color'],
          'circle-stroke-width': 2,
          'circle-opacity': 0.7
        }
      })

      // Добавляем обработчик клика
      map.current.on('click', 'schools-circles', (e) => {
        const coordinates = e.features[0].geometry.coordinates.slice()
        const properties = e.features[0].properties

        // Создаем попап
        const popup = new maplibregl.Popup()
          .setLngLat(coordinates)
          .setHTML(`
            <div class="popup-content">
              <h4>${properties.organization_name}</h4>
              <p><strong>Рейтинг:</strong> ⭐ ${properties.rating || 'Н/Д'}</p>
              <p><strong>Район:</strong> ${properties.district}</p>
              <p><strong>Тип:</strong> ${
                properties.is_private ? 'Частная' : 
                properties.education_type === 'комфортная школа' ? 'Комфортная' : 'Государственная'
              }</p>
              <p><strong>Адрес:</strong> ${properties.micro_district}</p>
              ${properties.capacity_shifts ? `<p><strong>Вместимость:</strong> ${properties.capacity_shifts}</p>` : ''}
              ${properties.note_from_list ? `<p><strong>Описание:</strong> ${properties.note_from_list}</p>` : ''}
            </div>
          `)

        map.current.getCanvas().style.cursor = 'pointer'
        popup.addTo(map.current)
      })

      // Изменяем курсор при наведении
      map.current.on('mouseenter', 'schools-circles', () => {
        map.current.getCanvas().style.cursor = 'pointer'
      })

      map.current.on('mouseleave', 'schools-circles', () => {
        map.current.getCanvas().style.cursor = ''
      })
    }
  }, [filteredSchools])

  return (
    <div className="map-container">
      <h3>Интерактивная карта</h3>
      <div className="map-wrapper">
        <div ref={mapContainer} style={{ height: '500px', width: '100%' }} />
      </div>
      
      <div className="map-legend">
        <h4>Легенда</h4>
        <div className="legend-items">
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#10B981' }}></div>
            <span>Гос</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#F59E0B' }}></div>
            <span>Комфорт</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#3B82F6' }}></div>
            <span>Частные</span>
          </div>
        </div>
        <p className="legend-note">Размер круга зависит от данных circle_radius</p>
      </div>
    </div>
  )
}

export default MapSchPol
