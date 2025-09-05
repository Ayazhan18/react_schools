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
      const p = school.properties || {}
      const district = p.district ?? p.District ?? p.district_name_ru ?? p.DISTRICT
      const matchesDistrict = filters.district === 'Все районы' || district === filters.district

      const search = String(filters.searchSchool || '').toLowerCase()
      const matchesSearch = !search || String(p.organization_name || p.school_name || '').toLowerCase().includes(search)

      const et = String(p.education_type || '').toLowerCase()
      const isPrivate = !!p.is_private || /частн/.test(et)
      const isComfort = /комфорт/.test(et)
      const isGov = !isPrivate && !isComfort
      const sel = filters.categories || { gov: true, comfort: true, private: true }
      const anySelected = !!(sel.gov || sel.comfort || sel.private)
      const matchesCategories = !anySelected || (sel.gov && isGov) || (sel.comfort && isComfort) || (sel.private && isPrivate)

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

    map.current.once('load', () => {
      // Добавляем слой районов
      if (districtsData.length > 0 && !map.current.getSource('districts')) {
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

      // Добавляем слой школ сразу при загрузке карты
      if (schoolsData.length > 0) {
        addSchoolsLayer(schoolsData)
      }
    })

    // Если стиль перезагружается (например, по сети), повторно добавляем слои
    const onStyleData = () => {
      if (!map.current) return
      if (map.current.isStyleLoaded()) {
        try {
          if (!map.current.getSource('districts') && districtsData.length) {
            map.current.addSource('districts', {
              type: 'geojson',
              data: {
                type: 'FeatureCollection',
                features: districtsData.map(district => ({
                  type: 'Feature',
                  geometry: district.geometry,
                  properties: { name: district.properties.name_ru, ...district.properties }
                }))
              }
            })
            map.current.addLayer({ id: 'districts-fill', type: 'fill', source: 'districts', paint: { 'fill-color': '#f3f4f6', 'fill-opacity': 0.3 } })
            map.current.addLayer({ id: 'districts-border', type: 'line', source: 'districts', paint: { 'line-color': '#6b7280', 'line-width': 1 } })
            map.current.addLayer({ id: 'districts-labels', type: 'symbol', source: 'districts', layout: { 'text-field': ['get', 'name'], 'text-font': ['Open Sans Regular'], 'text-size': 12, 'text-anchor': 'center', 'text-allow-overlap': false, 'text-ignore-placement': false }, paint: { 'text-color': '#374151', 'text-halo-color': '#ffffff', 'text-halo-width': 1 } })
          }
          addSchoolsLayer(filteredSchools.length ? filteredSchools : schoolsData)
        } catch (e) {
          console.warn('Re-applying layers failed', e)
        }
      }
    }
    map.current.on('styledata', onStyleData)

    return () => {
      if (map.current) {
        try {
          map.current.off('styledata', onStyleData)
        } catch {}
        map.current.remove()
        map.current = null
      }
    }
  }, [districtsData, schoolsData])

  const addSchoolsLayer = (schools) => {
    if (!map.current || !map.current.isStyleLoaded()) return

    // Удаляем старый слой школ, если он существует
    try { if (map.current.getLayer('schools-circles')) map.current.removeLayer('schools-circles') } catch {}
    try { if (map.current.getSource('schools')) map.current.removeSource('schools') } catch {}

    // Добавляем новый слой школ
    if (schools.length > 0) {
      map.current.addSource('schools', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: schools.map(school => ({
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
      const onClick = (e) => {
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
      }
      // Во избежание дублирования обработчиков — снимаем и навешиваем заново
      try { map.current.off('click', 'schools-circles', onClick) } catch {}
      map.current.on('click', 'schools-circles', onClick)

      // Изменяем курсор при наведении
      const onEnter = () => {
        map.current.getCanvas().style.cursor = 'pointer'
      }
      const onLeave = () => {
        map.current.getCanvas().style.cursor = ''
      }
      try { map.current.off('mouseenter', 'schools-circles', onEnter) } catch {}
      try { map.current.off('mouseleave', 'schools-circles', onLeave) } catch {}
      map.current.on('mouseenter', 'schools-circles', onEnter)
      map.current.on('mouseleave', 'schools-circles', onLeave)
    }
  }

  useEffect(() => {
    if (!map.current || !map.current.isStyleLoaded()) return

    // Обновляем слой школ с отфильтрованными данными
    addSchoolsLayer(filteredSchools)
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
