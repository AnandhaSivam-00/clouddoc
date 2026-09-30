import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { ArrowLeft } from 'lucide-react';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4" style={{ backgroundColor: 'var(--theme-bg-page)' }}>
      <div className="text-center space-y-6 max-w-md">
        {/* Minimal 404 Visual */}
        <h1 className="text-9xl font-bold opacity-20 select-none hover:translate-y-[-0.8rem] transition-all duration-700 ease-in-out" style={{ color: 'var(--theme-primary)' }}>
          404
        </h1>
        
        <div className="space-y-2">
          <h2 className="text-3xl font-bold" style={{ color: 'var(--theme-text-primary)' }}>
            You entered into the AREA 51
          </h2>
          <p className="text-lg" style={{ color: 'var(--theme-text-secondary)' }}>
            The things you are looking for doesn't exist or has been moved. Go back or the military will arrest you :)
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto flex items-center gap-2 rounded-xl transition-all border-white/10 hover:bg-white/5"
            style={{ color: 'var(--theme-text-primary)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
