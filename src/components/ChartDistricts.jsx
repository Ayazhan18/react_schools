import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

function ChartDistricts({ schoolsData, filters }) {
  const [districtStats, setDistrictStats] = useState([])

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

    // Группируем по районам
    const districtGroups = {}
    filtered.forEach(school => {
      const district = school.properties.district
      if (!districtGroups[district]) {
        districtGroups[district] = {
          district: district.replace(' район', ''),
          total: 0,
          gov: 0,
          comfort: 0,
          private: 0
        }
      }
      
      districtGroups[district].total++
      
      if (school.properties.is_private) {
        districtGroups[district].private++
      } else if (school.properties.education_type === 'комфортная школа') {
        districtGroups[district].comfort++
      } else {
        districtGroups[district].gov++
      }
    })

               // Сортируем по количеству школ
           const sortedDistricts = Object.values(districtGroups)
             .sort((a, b) => b.total - a.total)

           setDistrictStats(sortedDistricts)
  }, [schoolsData, filters])

           return (
           <div className="chart-container">
             <h3>Статистика по районам</h3>
      <div className="chart-wrapper">
        <ResponsiveContainer width="100%" height={360}>
          <BarChart data={districtStats} margin={{ left: 10, right: 10, bottom: 70 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="district" 
              angle={-35}
              textAnchor="end"
              height={90}
              tickMargin={12}
              dy={10}
              tick={{ fontSize: 10 }}
            />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="gov" fill="#10B981" name="Гос" />
            <Bar dataKey="comfort" fill="#F59E0B" name="Комфорт" />
            <Bar dataKey="private" fill="#3B82F6" name="Частные" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      <div className="chart-summary">
        <h4>Итоги фильтра</h4>
        <div className="summary-stats">
          <p>Выбран район: {filters.district}</p>
          <p>Найдено школ: {schoolsData.filter(school => {
            const matchesDistrict = filters.district === 'Все районы' || 
              school.properties.district === filters.district
            const matchesSearch = !filters.searchSchool || 
              school.properties.organization_name.toLowerCase().includes(filters.searchSchool.toLowerCase())
            const isGov = !school.properties.is_private
            const isComfort = school.properties.education_type === 'комфортная школа'
            const isPrivate = school.properties.is_private
            const matchesCategories = 
              (filters.categories.gov && isGov) ||
              (filters.categories.comfort && isComfort) ||
              (filters.categories.private && isPrivate)
            return matchesDistrict && matchesSearch && matchesCategories
          }).length}</p>
          <p>Гос: {schoolsData.filter(s => !s.properties.is_private && 
            (filters.district === 'Все районы' || s.properties.district === filters.district) &&
            (filters.categories.gov)).length}</p>
          <p>Комфорт: {schoolsData.filter(s => s.properties.education_type === 'комфортная школа' && 
            (filters.district === 'Все районы' || s.properties.district === filters.district) &&
            (filters.categories.comfort)).length}</p>
          <p>Частные: {schoolsData.filter(s => s.properties.is_private && 
            (filters.district === 'Все районы' || s.properties.district === filters.district) &&
            (filters.categories.private)).length}</p>
        </div>
      </div>
    </div>
  )
}

export default ChartDistricts
