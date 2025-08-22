import { useState, useEffect } from 'react'
import './App.css'
import Header from './components/Header'
import Filters from './components/Filters'
import MapSchPol from './components/MapSchPol'
import ChartDistricts from './components/ChartDistricts'
import SchTable from './components/SchTable'
import LineChartYear from './components/LineChartYear'
import MapForecast from './components/MapForecast'
import Renovation from './components/Renovation'

function App() {
  const [currentPage, setCurrentPage] = useState('main') // main, forecast, recommendations
  const [schoolsData, setSchoolsData] = useState([])
  const [balanceData, setBalanceData] = useState([])
  const [districtsData, setDistrictsData] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    district: 'Все районы',
    searchSchool: '',
    categories: {
      gov: true,
      comfort: true,
      private: true
    },
    year: 2024
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        // Загружаем данные школ
        const schoolsResponse = await fetch('/data/schools_enriched.geojson')
        const schoolsJson = await schoolsResponse.json()
        setSchoolsData(schoolsJson.features || [])

        // Загружаем данные баланса (прогноз)
        const balanceResponse = await fetch('/data/balance_enriched.geojson')
        const balanceJson = await balanceResponse.json()
        setBalanceData(balanceJson.features || [])

        // Загружаем границы районов
        const districtsResponse = await fetch('/data/almaty_gdf.geojson')
        const districtsJson = await districtsResponse.json()
        setDistrictsData(districtsJson.features || [])

      } catch (error) {
        console.error('Ошибка загрузки данных:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const handlePageChange = (page) => {
    setCurrentPage(page)
  }

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters)
  }

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Загрузка данных о школах Алматы...</p>
      </div>
    )
  }

  return (
    <div className="app">
      <Header 
        currentPage={currentPage} 
        onPageChange={handlePageChange}
        schoolsData={schoolsData}
      />
      
      <div className="main-content">
        <Filters 
          filters={filters} 
          onFiltersChange={handleFiltersChange}
          currentPage={currentPage}
          districtsData={districtsData}
        />
        
        {currentPage === 'main' && (
          <div className="main-page">
            <div className="metrics-cards">
              <div className="metric-card">
                <h3>{schoolsData.length}</h3>
                <p>Всего школ</p>
                <span className="subtitle">{districtsData.length} районов</span>
              </div>
              <div className="metric-card">
                <h3>{schoolsData.filter(s => !s.properties.is_private).length}</h3>
                <p>Государственные</p>
                <span className="subtitle">Категория: гос</span>
              </div>
              <div className="metric-card">
                <h3>{schoolsData.filter(s => s.properties.education_type === 'комфортная школа').length}</h3>
                <p>Комфортные</p>
                <span className="subtitle">Категория: комфортная</span>
              </div>
              <div className="metric-card">
                <h3>{schoolsData.filter(s => s.properties.is_private).length}</h3>
                <p>Частные</p>
                <span className="subtitle">Категория: частная</span>
              </div>
            </div>
            
            <div className="content-grid">
              <div className="left-column">
                <MapSchPol 
                  schoolsData={schoolsData} 
                  filters={filters}
                  districtsData={districtsData}
                />
              </div>
              <div className="right-column">
                <ChartDistricts 
                  schoolsData={schoolsData} 
                  filters={filters}
                />
              </div>
            </div>
            
            <div className="full-width-table">
              <SchTable 
                schoolsData={schoolsData} 
                filters={filters}
              />
            </div>
          </div>
        )}

        {currentPage === 'forecast' && (
          <div className="forecast-page">
            <div className="metrics-cards">
              <div className="metric-card">
                <h3>{balanceData.filter(b => b.properties.deficit > 0).length}</h3>
                <p>Дефицит</p>
                <span className="subtitle">Школы с нехваткой мест</span>
              </div>
              <div className="metric-card">
                <h3>{balanceData.filter(b => b.properties.surplus > 0).length}</h3>
                <p>Профицит</p>
                <span className="subtitle">Школы с избытком мест</span>
              </div>
              <div className="metric-card">
                <h3>{balanceData.filter(b => b.properties.deficit === 0 && b.properties.surplus === 0).length}</h3>
                <p>Сбалансированные</p>
                <span className="subtitle">Оптимальная загрузка</span>
              </div>
            </div>
            
            <div className="content-grid">
              <div className="left-column">
                <MapForecast 
                  balanceData={balanceData} 
                  filters={filters}
                  districtsData={districtsData}
                />
              </div>
              <div className="right-column">
                <LineChartYear 
                  balanceData={balanceData} 
                  filters={filters}
                />
              </div>
            </div>
          </div>
        )}

        {currentPage === 'recommendations' && (
          <div className="recommendations-page">
            <Renovation 
              schoolsData={schoolsData}
              balanceData={balanceData}
              filters={filters}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default App
