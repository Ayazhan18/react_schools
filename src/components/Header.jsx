import { useState } from 'react'

function Header({ currentPage, onPageChange, schoolsData }) {
  const [showHelp, setShowHelp] = useState(false)

  const getFilteredSchoolsCount = () => {
    return schoolsData.length
  }

  const getFilteredStats = () => {
    const gov = schoolsData.filter(s => !s.properties.is_private).length
    const comfort = schoolsData.filter(s => s.properties.education_type === 'комфортная школа').length
    const private_schools = schoolsData.filter(s => s.properties.is_private).length
    
    return { gov, comfort, private_schools }
  }

  const stats = getFilteredStats()

  return (
    <header className="header">
      <div className="header-left">
        <h1 className="header-title">School Analytics Алматы</h1>
      </div>
      
      <div className="header-right">
        <button 
          className="help-button"
          onClick={() => setShowHelp(!showHelp)}
          title="Помощь"
        >
          ?
        </button>
        
        {currentPage !== 'main' && (
          <button 
            className="nav-button home-button"
            onClick={() => onPageChange('main')}
            title="Главная страница"
          >
            Главная
          </button>
        )}
        
        <button 
          className={`nav-button ${currentPage === 'forecast' ? 'active' : ''}`}
          onClick={() => onPageChange('forecast')}
        >
          Прогноз дефицита
        </button>
        
        <button 
          className={`nav-button ${currentPage === 'recommendations' ? 'active' : ''}`}
          onClick={() => onPageChange('recommendations')}
        >
          Рекомендации
        </button>
      </div>

      {showHelp && (
        <div className="help-modal">
          <div className="help-content">
            <h3>Справка по использованию</h3>
            <p><strong>Главная страница:</strong> Общая статистика школ, карта и аналитика по районам</p>
            <p><strong>Прогноз дефицита:</strong> Анализ загруженности школ и прогнозы на будущие годы</p>
            <p><strong>Рекомендации:</strong> Предложения по развитию образовательной инфраструктуры</p>
            <button onClick={() => setShowHelp(false)}>Закрыть</button>
          </div>
        </div>
      )}
    </header>
  )
}

export default Header
