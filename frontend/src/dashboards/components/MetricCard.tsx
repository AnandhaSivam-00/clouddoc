import { useNavigate } from "react-router-dom";
import { Skeleton } from "../../components/ui/skeleton";

export const MetricCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  value: number | undefined;
  statLabels?: string[];
  statValues?: number[];
  loading: boolean;
  navigateTo?: string;
}> = ({ icon, title, value, statLabels, statValues, loading, navigateTo }) => {
  const navigate = useNavigate();

  return (
    <div 
      onClick={() => navigateTo && navigate(navigateTo)}
      className="relative overflow-hidden bg-[#1a1a2e] rounded-xl p-4 border border-white/5 backdrop-blur-sm group hover:scale-[1.02] transition-all duration-300"
    >
      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/5 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className="relative z-10 flex flex-row justify-between h-full gap-3">
        <div className="flex flex-col items-start justify-between">
          <div className="p-2.5 rounded-xl bg-white/15 backdrop-blur-sm mb-2 md:mb-3!">
            {icon}
          </div>
          <div>
            {loading ? (<Skeleton className="h-9 w-15" />) : (
              <p className="text-3xl font-bold text-white leading-none mb-3">{value}</p>
            )}
            <p className="text-[11px] font-medium text-white/60 uppercase tracking-widest">{title}</p>
          </div>
        </div>
        <div className="flex flex-col justify-start items-end gap-y-2 text-right">
          {(statLabels && statLabels.length > 0 && statValues && statValues.length > 0) && (
            statLabels.map((label, index) => {
              return (
                <div key={index}>
                  <p className="text-[10px] font-medium text-white/50 uppercase tracking-wider">{label}</p>
                  {loading ? (<Skeleton className="h-5 w-5" />) : (
                    <p className="text-xs font-semibold text-white/80 mt-0.5">{statValues[index]}</p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  )
};