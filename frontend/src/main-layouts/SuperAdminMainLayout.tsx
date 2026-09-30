import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ActivePage } from "../types/navigation";
import { useIsMobile } from "../components/ui/use-mobile";

type Activepage = "dashboard" | "admin" | "users" | "organizations" | "folders" | "access" | "files" | "shared" | "activity" | "profile" | "settings";

const SuperAdminMainLayout = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const isMobile = useIsMobile();

    const activePage =
        (location.pathname.split("/")[2] || "home") as ActivePage;

    const handlePageChange = (page: ActivePage) => {
        navigate(`/super-admin/${page === "home" ? "" : page}`);
    };

    return (
        <div className="min-h-screen w-full overflow-x-hidden" style={{ backgroundColor: 'var(--theme-bg-page)' }}>
            <Header
                activePage={activePage}
                onPageChange={handlePageChange}
            />
            <div className="flex w-full overflow-x-hidden">
                {!isMobile && (
                    <Sidebar
                        activePage={activePage}
                        onPageChange={handlePageChange}
                    />
                )}
                <main className={`flex-1 w-full ${isMobile ? 'px-4 py-6' : 'p-6 pl-28'}`}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default SuperAdminMainLayout