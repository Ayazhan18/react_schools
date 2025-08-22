import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'

function Renovation({ schoolsData, balanceData, filters }) {
  const [recommendations, setRecommendations] = useState([])
  const [priorityData, setPriorityData] = useState([])

  useEffect(() => {
    // Анализируем данные и формируем рекомендации
    const deficitSchools = balanceData.filter(item => {
      const year = filters.year
      const deficit = item.properties[`deficit_${year}`] || item.properties.deficit || 0
      return deficit > 0
    })

    const oldSchools = schoolsData.filter(school => {
      const yearBuilt = school.properties.year_built || 0
      return yearBuilt < 1990
    })

    const lowRatingSchools = schoolsData.filter(school => {
      const rating = school.properties.rating || 0
      return rating < 3.5
    })

    // Формируем рекомендации
    const recs = []

    // Рекомендации по расширению школ с дефицитом
    if (deficitSchools.length > 0) {
      recs.push({
        type: 'Расширение',
        priority: 'Высокий',
        description: `Необходимо расширить ${deficitSchools.length} школ для устранения дефицита мест`,
        schools: deficitSchools.slice(0, 5).map(s => s.properties.school_name || 'Школа'),
        color: '#EF4444'
      })
    }

    // Рекомендации по реновации старых школ
    if (oldSchools.length > 0) {
      recs.push({
        type: 'Реновация',
        priority: 'Средний',
        description: `Требуется реновация ${oldSchools.length} школ, построенных до 1990 года`,
        schools: oldSchools.slice(0, 5).map(s => s.properties.organization_name),
        color: '#F59E0B'
      })
    }

    // Рекомендации по улучшению школ с низким рейтингом
    if (lowRatingSchools.length > 0) {
      recs.push({
        type: 'Улучшение',
        priority: 'Средний',
        description: `Необходимо улучшить качество образования в ${lowRatingSchools.length} школах с низким рейтингом`,
        schools: lowRatingSchools.slice(0, 5).map(s => s.properties.organization_name),
        color: '#3B82F6'
      })
    }

    setRecommendations(recs)

    // Данные для круговой диаграммы приоритетов
    const priorityStats = [
      { name: 'Высокий приоритет', value: recs.filter(r => r.priority === 'Высокий').length, color: '#EF4444' },
      { name: 'Средний приоритет', value: recs.filter(r => r.priority === 'Средний').length, color: '#F59E0B' },
      { name: 'Низкий приоритет', value: recs.filter(r => r.priority === 'Низкий').length, color: '#10B981' }
    ]
    setPriorityData(priorityStats)
  }, [schoolsData, balanceData, filters])

  return (
    <div className="renovation-container">
      <h2>Рекомендации по развитию образовательной инфраструктуры</h2>
      
      <div className="recommendations-grid">
        <div className="recommendations-list">
          <h3>Приоритетные направления</h3>
          {recommendations.map((rec, index) => (
            <div key={index} className="recommendation-card">
              <div className="rec-header">
                <h4>{rec.type}</h4>
                <span className={`priority-badge priority-${rec.priority.toLowerCase()}`}>
                  {rec.priority}
                </span>
              </div>
              <p className="rec-description">{rec.description}</p>
              {rec.schools.length > 0 && (
                <div className="rec-schools">
                  <strong>Примеры школ:</strong>
                  <ul>
                    {rec.schools.map((school, idx) => (
                      <li key={idx}>{school}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="priority-chart">
          <h3>Распределение по приоритетам</h3>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={priorityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="summary-section">
        <h3>Общие выводы</h3>
        <div className="summary-cards">
          <div className="summary-card">
            <h4>Всего рекомендаций</h4>
            <p className="summary-number">{recommendations.length}</p>
          </div>
          <div className="summary-card">
            <h4>Высокий приоритет</h4>
            <p className="summary-number">{recommendations.filter(r => r.priority === 'Высокий').length}</p>
          </div>
          <div className="summary-card">
            <h4>Средний приоритет</h4>
            <p className="summary-number">{recommendations.filter(r => r.priority === 'Средний').length}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Renovation
