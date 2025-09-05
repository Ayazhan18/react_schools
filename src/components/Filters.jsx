import { useState, useEffect } from 'react'

function Filters({ filters, onFiltersChange, currentPage, districtsData }) {
  const [districts, setDistricts] = useState([])

  useEffect(() => {
    // Извлекаем уникальные названия районов из данных
    const uniqueDistricts = [...new Set(districtsData.map(d => d.properties.name_ru))]
      .filter(district => district !== 'г. Алматы') // Исключаем "г. Алматы"
    setDistricts(['Все районы', ...uniqueDistricts])
  }, [districtsData])

  const handleDistrictChange = (e) => {
    onFiltersChange({
      ...filters,
      district: e.target.value
    })
  }

  const handleSearchChange = (e) => {
    onFiltersChange({
      ...filters,
      searchSchool: e.target.value
    })
  }

  const handleCategoryChange = (category) => {
    onFiltersChange({
      ...filters,
      categories: {
        ...filters.categories,
        [category]: !filters.categories[category]
      }
    })
  }

  const handleYearChange = (e) => {
    onFiltersChange({
      ...filters,
      year: parseInt(e.target.value)
    })
  }

  return (
    <div className="filters-container">
      <div className="filters-section">
        <h3>Фильтры</h3>
        
        <div className="filter-group">
          <label>Район:</label>
          <select 
            value={filters.district} 
            onChange={handleDistrictChange}
            className="filter-select"
          >
            {districts.map(district => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Поиск школы:</label>
          <input
            type="text"
            value={filters.searchSchool}
            onChange={handleSearchChange}
            placeholder="Начни вводить название... (например, №207)"
            className="filter-input"
          />
        </div>

        <div className="filter-group">
          <label>Категории:</label>
          <div className="checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={filters.categories.gov}
                onChange={() => handleCategoryChange('gov')}
              />
              Государственные
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={filters.categories.comfort}
                onChange={() => handleCategoryChange('comfort')}
              />
              Комфортные
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={filters.categories.private}
                onChange={() => handleCategoryChange('private')}
              />
              Частные
            </label>
          </div>
        </div>

        {currentPage === 'forecast' && (
          <div className="filter-group">
            <label>Год:</label>
            <select 
              value={filters.year} 
              onChange={handleYearChange}
              className="filter-select"
            >
              <option value={2024}>2024</option>
              <option value={2025}>2025</option>
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
              <option value={2028}>2028</option>
              <option value={2029}>2029</option>
              <option value={2030}>2030</option>
            </select>
          </div>
        )}
      </div>
    </div>
  )
}

export default Filters
