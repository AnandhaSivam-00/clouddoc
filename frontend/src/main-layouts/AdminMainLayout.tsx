import { useAppSelector } from '../hooks/redux-hooks';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { authUser } from '../features/auth/authSlice';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ActivePage } from '../types/navigation';
import { useIsMobile } from '../components/ui/use-mobile';

const AdminMainLayout = () => {
    const user = useAppSelector(authUser)
    const isMobile = useIsMobile();

    const location = useLocation();
    const navigate = useNavigate();

    const activePage =
        (location.pathname.split("/")[2] || "home") as ActivePage;

    const handlePageChange = (page: ActivePage) => {
        navigate(`/admin/${page === "home" ? "" : page}`);
        // localStorage.setItem("path",`/admin/${page === "home" ? "" : page}`)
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
                <main className={`flex-1 w-full ${isMobile ? 'px-4 py-6' : 'p-6 pl-28'}`}>
                    <Outlet />
                </main>
            </div>
        </div>
    )
}

export default AdminMainLayout