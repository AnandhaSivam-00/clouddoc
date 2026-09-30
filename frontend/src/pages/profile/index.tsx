import { Outlet, useLocation } from "react-router-dom";
import { useIsMobile } from "../../components/ui/use-mobile";


export function ProfileLayout() {
  const isMobile = useIsMobile();
  const location = useLocation();

  return (
    <div className="min-h-screen w-full">
      <div className="flex items-center gap-3 mb-1">
        <h1 className={`text-white mb-5 font-semibold ${isMobile ? 'text-lg' : 'text-3xl'}`}>
          {location.pathname.includes("settings") ? "Your Settings" : "Your Profile"}
        </h1>
      </div>

      <Outlet />
    </div>
  );
}
