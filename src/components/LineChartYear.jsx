import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

function LineChartYear({ balanceData, filters }) {
  const [chartData, setChartData] = useState([])

  useEffect(() => {
    // Группируем данные по годам
    const yearData = {}
    const years = [2024, 2025, 2026, 2027, 2028, 2029, 2030]
    
    years.forEach(year => {
      yearData[year] = {
        year,
        deficit: 0,
        surplus: 0,
        balanced: 0,
        total: 0
      }
    })

    balanceData.forEach(item => {
      const year = filters.year
      const deficit = item.properties[`deficit_${year}`] || item.properties.deficit || 0
      const surplus = item.properties[`surplus_${year}`] || item.properties.surplus || 0
      
      if (deficit > 0) {
        yearData[year].deficit++
      } else if (surplus > 0) {
        yearData[year].surplus++
      } else {
        yearData[year].balanced++
      }
      
      yearData[year].total++
    })

    // Создаем данные для всех лет
    const chartDataArray = years.map(year => ({
      year: year.toString(),
      'Школы с дефицитом': yearData[year]?.deficit || 0,
      'Школы с профицитом': yearData[year]?.surplus || 0,
      'Сбалансированные школы': yearData[year]?.balanced || 0
    }))

    setChartData(chartDataArray)
  }, [balanceData, filters.year])

  return (
    <div className="line-chart-container">
      <h3>Прогноз по годам ({filters.year})</h3>
      <div className="chart-wrapper">
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="year" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="Школы с дефицитом" 
              stroke="#EF4444" 
              strokeWidth={2}
              dot={{ fill: '#EF4444', strokeWidth: 2, r: 4 }}
            />
            <Line 
              type="monotone" 
              dataKey="Школы с профицитом" 
              stroke="#10B981" 
              strokeWidth={2}
              dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
            />
            <Line 
              type="monotone" 
              dataKey="Сбалансированные школы" 
              stroke="#3B82F6" 
              strokeWidth={2}
              dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      
      <div className="chart-summary">
        <h4>Статистика на {filters.year} год</h4>
        <div className="summary-stats">
          <p>Всего школ: {chartData.find(d => d.year === filters.year.toString())?.total || 0}</p>
          <p>С дефицитом: {chartData.find(d => d.year === filters.year.toString())?.['Школы с дефицитом'] || 0}</p>
          <p>С профицитом: {chartData.find(d => d.year === filters.year.toString())?.['Школы с профицитом'] || 0}</p>
          <p>Сбалансированные: {chartData.find(d => d.year === filters.year.toString())?.['Сбалансированные школы'] || 0}</p>
        </div>
      </div>
    </div>
  )
}

export default LineChartYear
