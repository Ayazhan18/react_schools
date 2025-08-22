import { useState, useEffect } from 'react'

function SchTable({ schoolsData, filters }) {
  const [filteredSchools, setFilteredSchools] = useState([])
  const [sortConfig, setSortConfig] = useState({ key: 'rating', direction: 'desc' })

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

    // Сортировка
    const sorted = [...filtered].sort((a, b) => sortData(a, b, sortConfig.key))

    setFilteredSchools(sorted)
  }, [schoolsData, filters, sortConfig])

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const sortData = (a, b, key) => {
    let aValue = a.properties[key] || 0
    let bValue = b.properties[key] || 0
    
    // Для строковых значений используем алфавитную сортировку
    if (typeof aValue === 'string' && typeof bValue === 'string') {
      aValue = aValue.toLowerCase()
      bValue = bValue.toLowerCase()
    }
    
    if (sortConfig.direction === 'asc') {
      return aValue > bValue ? 1 : -1
    } else {
      return aValue < bValue ? 1 : -1
    }
  }

  const getSchoolType = (school) => {
    if (school.properties.is_private) return 'Частная'
    if (school.properties.education_type === 'комфортная школа') return 'Комфортная'
    return 'Государственная'
  }

  const getSchoolTypeColor = (school) => {
    if (school.properties.is_private) return '#3B82F6'
    if (school.properties.education_type === 'комфортная школа') return '#F59E0B'
    return '#10B981'
  }

  return (
    <div className="table-container">
      <h3>Список школ</h3>
      <div className="table-wrapper">
        <table className="schools-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('organization_name')}>
                Название школы
                {sortConfig.key === 'organization_name' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}
                  </span>
                )}
              </th>
              <th onClick={() => handleSort('district')}>
                Район
                {sortConfig.key === 'district' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}
                  </span>
                )}
              </th>
              <th onClick={() => handleSort('education_type')}>
                Категории школ
                {sortConfig.key === 'education_type' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}
                  </span>
                )}
              </th>
              <th onClick={() => handleSort('capacity_shifts')}>
                Вместимость
                {sortConfig.key === 'capacity_shifts' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}
                  </span>
                )}
              </th>
              <th>Кол-во детей 2024</th>
              <th>Кол-во детей 2025</th>
              <th>Дефицит</th>
              <th>Профицит</th>
              <th onClick={() => handleSort('rating')}>
                Рейтинг
                {sortConfig.key === 'rating' && (
                  <span className="sort-indicator">
                    {sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}
                  </span>
                )}
              </th>
              <th>Адрес</th>
            </tr>
          </thead>
          <tbody>
            {filteredSchools.slice(0, 20).map(school => (
              <tr key={school.properties['Unnamed: 0']}>
                <td className="school-name">
                  {school.properties.organization_name}
                </td>
                <td>{school.properties.district}</td>
                <td>
                  <span 
                    className="school-type"
                    style={{ backgroundColor: getSchoolTypeColor(school) }}
                  >
                    {getSchoolType(school)}
                  </span>
                </td>
                <td>{school.properties.capacity_shifts || 'Н/Д'}</td>
                <td>{school.properties.total_2024 || 'Н/Д'}</td>
                <td>{school.properties.forecast_total || 'Н/Д'}</td>
                <td className={school.properties.deficit > 0 ? 'deficit' : ''}>
                  {school.properties.deficit || '0'}
                </td>
                <td className={school.properties.surplus > 0 ? 'surplus' : ''}>
                  {school.properties.surplus || '0'}
                </td>
                <td className="rating">
                  ⭐ {school.properties.rating || 'Н/Д'}
                </td>
                <td className="address">
                  {school.properties.micro_district}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {filteredSchools.length > 20 && (
        <div className="table-footer">
          <p>Показано 20 из {filteredSchools.length} школ</p>
        </div>
      )}
    </div>
  )
}

export default SchTable
