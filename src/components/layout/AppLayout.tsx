import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import NotificationDialog from '@/components/NotificationDialog';

const AppLayout = () => {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {isMobile ? (
        <>
          <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-sidebar flex items-center px-4 gap-3">
            <button onClick={() => setOpen(true)} className="text-sidebar-foreground">
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="font-display text-lg font-bold text-sidebar-foreground">LibraSync</h1>
          </header>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent side="left" className="p-0 w-64 bg-sidebar border-none">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Sidebar onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <main className="pt-14 p-4">
            <Outlet />
          </main>
        </>
      ) : (
        <>
          <Sidebar />
          <main className="ml-64 p-8">
            <Outlet />
          </main>
        </>
      )}
      <NotificationDialog />
    </div>
  );
};

export default AppLayout;
