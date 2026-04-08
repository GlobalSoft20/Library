import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Bell, X } from 'lucide-react';

interface NotificationData {
  table: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  record: any;
}

const NotificationDialog = () => {
  const [notification, setNotification] = useState<NotificationData | null>(null);
  const [countdown, setCountdown] = useState(10);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Subscribe to real-time changes on key tables
    const tables = ['borrowing_records', 'books', 'students', 'staff', 'activity_logs'];

    const subscriptions = tables.map(table => {
      return supabase
        .channel(`${table}_changes`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: table
          },
          (payload) => {
            console.log('New data detected:', payload);
            setNotification({
              table,
              action: 'INSERT',
              record: payload.new
            });
            setIsVisible(true);
            setCountdown(10);
          }
        )
        .subscribe();
    });

    return () => {
      subscriptions.forEach(sub => supabase.removeChannel(sub));
    };
  }, []);

  useEffect(() => {
    if (isVisible && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setIsVisible(false);
      setNotification(null);
    }
  }, [isVisible, countdown]);

  const handleDismiss = () => {
    setIsVisible(false);
    setNotification(null);
  };

  const getMessage = () => {
    if (!notification) return '';

    const { table, record } = notification;

    switch (table) {
      case 'borrowing_records':
        return `New book borrowing recorded! Student ID: ${record.student_id}`;
      case 'books':
        return `New book added to library: "${record.title}"`;
      case 'students':
        return `New student registered: ${record.first_name} ${record.last_name}`;
      case 'staff':
        return `New staff member added: ${record.full_name}`;
      case 'activity_logs':
        return `New activity logged in the system`;
      default:
        return `New data added to ${table}`;
    }
  };

  return (
    <Dialog open={isVisible} onOpenChange={setIsVisible}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-500" />
            New Data Notification
          </DialogTitle>
          <DialogDescription>
            {getMessage()}
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Auto-dismissing in {countdown} seconds...
          </div>
          <Button variant="outline" size="sm" onClick={handleDismiss}>
            <X className="w-4 h-4 mr-1" />
            Dismiss
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NotificationDialog;