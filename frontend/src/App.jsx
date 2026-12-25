import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HeroSearch from './components/HeroSearch';
import CategorySection from './components/CategorySection';
import BusinessGrid from './components/BusinessGrid';
import Footer from './components/Footer';
import { fetchPublicBusinesses } from './api/businesses';

export default function App() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [city, setCity] = useState('');
  const [businesses, setBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setIsLoading(true);
    fetchPublicBusinesses({
      query,
      category,
      city,
      signal: controller.signal,
    }).then((results) => {
      if (active) {
        setBusinesses(results);
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [query, category, city]);

  const hasActiveFilters = query.trim() !== '' || category !== 'all' || city.trim() !== '';

  const handleNavigate = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleClearFilters = () => {
    setQuery('');
    setCategory('all');
    setCity('');
    handleNavigate('explore');
  };

  const showNotice = (message) => {
    setNotice(message);
    window.clearTimeout(window.__bmsNoticeTimer);
    window.__bmsNoticeTimer = window.setTimeout(() => {
      setNotice('');
    }, 3200);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FC] text-[#202033]">
      <Navbar
        onNavigate={handleNavigate}
        onActionNotice={(label) =>
          showNotice(`${label} will be connected in the upcoming authentication milestone.`)
        }
      />

      <main className="flex-1">
        <HeroSearch
          query={query}
          onQueryChange={setQuery}
          category={category}
          onCategoryChange={setCategory}
          city={city}
          onCityChange={setCity}
          onSearchSubmit={() => handleNavigate('explore')}
        />

        <CategorySection
          activeCategory={category}
          onSelectCategory={(selected) => {
            setCategory(selected);
            if (selected !== 'all') {
              handleNavigate('explore');
            }
          }}
        />

        <BusinessGrid
          businesses={businesses}
          isLoading={isLoading}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearFilters}
          onViewDetails={(biz) =>
            showNotice(`Viewing details for "${biz.name}" will open the business detail page.`)
          }
        />
      </main>

      <Footer
        onNavigate={handleNavigate}
        onActionNotice={(label) =>
          showNotice(`${label} page will be added in an upcoming release.`)
        }
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-[8px] border border-[#E6E8F0] bg-[#25254B] px-4 py-3 text-[13px] font-medium text-[#FFFFFF] shadow-[0_4px_12px_rgba(32,32,51,0.16)]"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
