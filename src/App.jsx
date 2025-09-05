import { useState, useEffect, useMemo } from 'react'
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
  const [currentPage, setCurrentPage] = useState('main') // 'main' | 'forecast' | 'recommendations'
  const [schoolsData, setSchoolsData] = useState([])
  const [balanceData, setBalanceData] = useState([])
  const [districtsData, setDistrictsData] = useState([])
  const [loading, setLoading] = useState(true)

  const [filters, setFilters] = useState({
    district: 'Все районы',
    searchSchool: '',
    categories: { gov: true, comfort: true, private: true },
    year: 2024
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        // Школы
        const schoolsResponse = await fetch('/data/schools_enriched.geojson')
        const schoolsJson = await schoolsResponse.json()
        setSchoolsData(schoolsJson.features || [])

        // Баланс/прогноз
        const balanceResponse = await fetch('/data/balance_enriched.geojson')
        const balanceJson = await balanceResponse.json()
        setBalanceData(balanceJson.features || [])

        // Районы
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

  const handlePageChange = (page) => setCurrentPage(page)
  const handleFiltersChange = (newFilters) => setFilters(newFilters)

  // -------- helpers --------
  const toNum = (v) => {
    if (v === null || v === undefined || v === '') return 0
    const n = Number(String(v).replace(',', '.'))
    return Number.isFinite(n) ? n : 0
  }
  const fmt = (n) => Number(n).toLocaleString('ru-RU')

  // -------- вычисления для блока forecast (только гос. школы) --------
  const {
    negCount2024,
    posCount2024,
    negSum2024,
    posSum2024
  } = useMemo(() => {
    const govBalances = (balanceData || []).filter(
      (b) => b?.properties?.education_type === 'государственная школа'
    )

    const negCount = govBalances.filter(
      (b) => toNum(b?.properties?.status_2024) < 0
    ).length

    const posCount = govBalances.filter(
      (b) => toNum(b?.properties?.status_2024) > 0
    ).length

    const negSum = govBalances.reduce((sum, b) => {
      const v = toNum(b?.properties?.status_2024)
      return v < 0 ? sum + v : sum
    }, 0)

    const posSum = govBalances.reduce((sum, b) => {
      const v = toNum(b?.properties?.status_2024)
      return v > 0 ? sum + v : sum
    }, 0)

    return {
      negCount2024: negCount,
      posCount2024: posCount,
      negSum2024: negSum,
      posSum2024: posSum
    }
  }, [balanceData])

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

        {/* ---------- MAIN PAGE ---------- */}
        {currentPage === 'main' && (
          <div className="main-page">
            <div className="metrics-cards">
              <div className="metric-card">
                <p>Всего школ</p>
                <h3>{fmt(schoolsData.length)}</h3>
              </div>
              <div className="metric-card">
                <p>Государственные</p>
                <h3>
                  {fmt(
                    schoolsData.filter(
                      (s) =>
                        !s?.properties?.is_private &&
                        s?.properties?.education_type !== 'комфортная школа'
                    ).length
                  )}
                </h3>
              </div>
              <div className="metric-card">
                <p>Комфортные</p>
                <h3>
                  {fmt(
                    schoolsData.filter(
                      (s) => s?.properties?.education_type === 'комфортная школа'
                    ).length
                  )}
                </h3>
              </div>
              <div className="metric-card">
                <p>Частные</p>
                <h3>
                  {fmt(schoolsData.filter((s) => s?.properties?.is_private).length)}
                </h3>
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
                <ChartDistricts schoolsData={schoolsData} filters={filters} />
              </div>
            </div>

            <div className="full-width-table">
              <SchTable schoolsData={schoolsData} filters={filters} />
            </div>
          </div>
        )}

        {currentPage === 'forecast' && (
          <div className="forecast-page">
            {(() => {
              const toNum = (v) => {
                if (v === null || v === undefined || v === '') return 0
                const n = Number(String(v).replace(',', '.'))
                return Number.isFinite(n) ? n : 0
              }
              const fmt = (n) => Number(n).toLocaleString('ru-RU')

              const govBalances = balanceData.filter(
                (b) => b?.properties?.education_type === 'государственная школа'
              )

              const negCount2024 = govBalances.filter(
                (b) => toNum(b?.properties?.status_2024) < 0
              ).length

              const posCount2024 = govBalances.filter(
                (b) => toNum(b?.properties?.status_2024) > 0
              ).length

              const negSum2024 = govBalances.reduce((sum, b) => {
                const v = toNum(b?.properties?.status_2024)
                return v < 0 ? sum + v : sum
              }, 0)

              const posSum2024 = govBalances.reduce((sum, b) => {
                const v = toNum(b?.properties?.status_2024)
                return v > 0 ? sum + v : sum
              }, 0)

              return (
                <div className="metrics-cards">
                  <div className="metric-card">
                    <p>Дефицит (кол-во школ)</p>
                    <h3>{fmt(negCount2024)}</h3>
                    <span className="subtitle">Гос. школы с нехваткой мест</span>
                  </div>

                  <div className="metric-card">
                    <p>Профицит (кол-во школ)</p>
                    <h3>{fmt(posCount2024)}</h3>
                    <span className="subtitle">Гос. школы с избытком мест</span>
                  </div>

                  <div className="metric-card">
                    <p>Сумма дефицита (мест)</p>
                    <h3>{fmt(negSum2024)}</h3>
                    <span className="subtitle">Общий недостаток мест</span>
                  </div>

                  <div className="metric-card">
                    <p>Сумма профицита (мест)</p>
                    <h3>{fmt(posSum2024)}</h3>
                    <span className="subtitle">Общий избыток мест</span>
                  </div>
                </div>
              )
            })()}

            <div className="content-grid">
              <div className="left-column">
                <MapForecast
                  balanceData={balanceData}
                  schoolsData={schoolsData}
                  filters={filters}
                  districtsData={districtsData}
                />
              </div>
              <div className="right-column">
                <LineChartYear
                  balanceData={balanceData}
                  filters={filters}
                  schoolsData={schoolsData}
                />
              </div>
            </div>
          </div>
        )}


        {/* ---------- RECOMMENDATIONS PAGE ---------- */}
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
