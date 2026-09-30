import { useAppSelector } from '../hooks/redux-hooks';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ActivePage } from '../types/navigation';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { useIsMobile, useScreenSize } from '../components/ui/use-mobile';

const UserMainLayout = () => {
   const isMobile = useIsMobile();
   const screenSize = useScreenSize();

    const location = useLocation();
    const navigate = useNavigate();

    const activePage =
        (location.pathname.split("/")[2] || "home") as ActivePage;

    const handlePageChange = (page: ActivePage) => {
        navigate(`/user/${page === "home" ? "" : page}`);
        // localStorage.setItem("path",`/admin/${page === "home" ? "" : page}`)
    };

    // Responsive padding based on screen size
    const getMainPadding = () => {
        if (isMobile) return 'px-3 py-4 sm:px-4 sm:py-6';
        if (screenSize === 'tablet') return 'p-4 pl-20';
        return 'p-6 pl-28';
    };

  return (
    <div className="min-h-screen w-full overflow-x-hidden" style={{ backgroundColor: 'var(--theme-bg-page)' }}>
            <Header
                activePage={activePage}
                onPageChange={handlePageChange}
            />
            <div className="flex w-full overflow-x-hidden">
                {!isMobile && (
                    <Sidebar activePage={activePage} onPageChange={handlePageChange} />
                )}
                <main className={`flex-1 w-full ${getMainPadding()}`}>
                    <Outlet />
                </main>
            </div>
        </div>
  )
}

export default UserMainLayout