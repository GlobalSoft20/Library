import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { BookOpen, Users, ArrowRightLeft, AlertTriangle, Clock, Activity, GraduationCap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const Dashboard = () => {
  const [stats, setStats] = useState({ borrowedToday: 0, returnedToday: 0, availableBooks: 0, overdue: 0 });
  const [recentBorrowed, setRecentBorrowed] = useState<any[]>([]);
  const [recentReturned, setRecentReturned] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);

  useEffect(() => {
    const fetchAll = async () => {
      const today = new Date().toISOString().split('T')[0];
      
      // Fetch stats and recent activities in parallel
      const [borrowed, returned, books, recentBorrowRes, recentReturnRes, activitiesRes] = await Promise.all([
        (supabase.from('borrowing_records').select('id', { count: 'exact' }) as any).eq('status', 'active'),
        (supabase.from('borrowing_records').select('id', { count: 'exact' }) as any).eq('status', 'returned'),
        (supabase.from('books').select('available_copies') as any),
        (supabase.from('borrowing_records').select('*, books(title), students(name, student_id), teachers(full_name, teacher_id)') as any).eq('status', 'active').order('created_at', { ascending: false }).limit(10),
        (supabase.from('borrowing_records').select('*, books(title), students(name, student_id), teachers(full_name, teacher_id)') as any).eq('status', 'returned').order('created_at', { ascending: false }).limit(10),
        (supabase.from('activity_logs').select('*') as any).order('created_at', { ascending: false }).limit(20),
      ]);
      
      const totalAvailable = (books.data || []).reduce((sum: number, b: any) => sum + (b.available_copies || 0), 0);
      setStats({
        borrowedToday: borrowed.count || 0,
        returnedToday: returned.count || 0,
        availableBooks: totalAvailable,
        overdue: 0,
      });
      setRecentBorrowed(recentBorrowRes.data || []);
      setRecentReturned(recentReturnRes.data || []);
      setRecentActivities(activitiesRes.data || []);
    };
    fetchAll();
  }, []);

  const getActivityIcon = (actionType: string) => {
    if (actionType.includes('book')) return '📚';
    if (actionType.includes('student')) return '👤';
    if (actionType.includes('teacher')) return '👨‍🏫';
    if (actionType.includes('borrow')) return '↗️';
    if (actionType.includes('return')) return '↖️';
    if (actionType.includes('staff')) return '👨‍💼';
    return '📋';
  };

  const getActivityLabel = (actionType: string) => {
    const labels: Record<string, string> = {
      'book_added': 'Book Added',
      'book_updated': 'Book Updated',
      'book_deleted': 'Book Deleted',
      'borrow_created': 'Book Borrowed',
      'return_created': 'Book Returned',
      'student_added': 'Student Added',
      'student_updated': 'Student Updated',
      'student_deleted': 'Student Deleted',
      'teacher_added': 'Teacher Added',
      'teacher_updated': 'Teacher Updated',
      'teacher_deleted': 'Teacher Deleted',
      'staff_added': 'Staff Added',
      'staff_updated': 'Staff Updated',
      'staff_deleted': 'Staff Deleted',
      'user_added': 'User Added',
      'user_updated': 'User Updated',
      'user_deleted': 'User Deleted',
      'school_info_updated': 'School Info Updated',
      'department_added': 'Department Added',
      'level_added': 'Level Added',
      'class_added': 'Class Added',
    };
    return labels[actionType] || actionType.replace(/_/g, ' ').toUpperCase();
  };

  const getBorrowerInfo = (record: any) => {
    const name = record.students?.name || record.teachers?.full_name || 'Unknown';
    const isTeacher = !!record.teacher_id;
    return { name, isTeacher };
  };

  const statCards = [
    { title: 'Borrowed', value: stats.borrowedToday, icon: ArrowRightLeft, color: 'text-primary' },
    { title: 'Returned', value: stats.returnedToday, icon: Clock, color: 'text-green-500' },
    { title: 'Available Books', value: stats.availableBooks, icon: BookOpen, color: 'text-blue-500' },
    { title: 'Overdue Alerts', value: stats.overdue, icon: AlertTriangle, color: 'text-yellow-500' },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Welcome back! Here's your library overview.</p>
      </div>
      
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {statCards.map((card) => (
          <Card key={card.title} className="border border-border hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2 px-3 sm:px-6 pt-4 sm:pt-6">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
              <card.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${card.color} shrink-0`} />
            </CardHeader>
            <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6">
              <div className="text-2xl sm:text-3xl font-display font-bold text-foreground">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Recent Borrowed */}
        <Card>
          <CardHeader><CardTitle className="font-display text-base sm:text-lg">Recent Borrowed</CardTitle></CardHeader>
          <CardContent>
            {recentBorrowed.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {recentBorrowed.map(r => {
                  const { name, isTeacher } = getBorrowerInfo(r);
                  return (
                    <div key={r.id} className="flex items-center justify-between p-2 rounded-lg border border-border">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-foreground text-sm truncate">{name}</p>
                          <Badge variant={isTeacher ? "secondary" : "outline"} className="text-xs shrink-0">
                            {isTeacher ? "Teacher" : "Student"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{r.books?.title}</p>
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <Badge variant="destructive" className="text-xs">Borrowed</Badge>
                        <p className="text-xs text-muted-foreground mt-1">{r.borrow_date?.split('T')[0]}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center h-32 sm:h-48 text-muted-foreground">
                <div className="text-center">
                  <ArrowRightLeft className="w-8 h-8 sm:w-10 sm:h-10 mx-auto mb-3 text-primary/40" />
                  <p className="text-xs sm:text-sm">No recent borrowing activity.</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Recent Returned */}
        <Card>
          <CardHeader><CardTitle className="font-display text-base sm:text-lg">Recent Returned</CardTitle></CardHeader>
          <CardContent>
            {recentReturned.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {recentReturned.map(r => {
                  const { name, isTeacher } = getBorrowerInfo(r);
                  return (
                    <div key={r.id} className="flex items-center justify-between p-2 rounded-lg border border-border">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-foreground text-sm truncate">{name}</p>
                          <Badge variant={isTeacher ? "secondary" : "outline"} className="text-xs shrink-0">
                            {isTeacher ? "Teacher" : "Student"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{r.books?.title}</p>
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <Badge variant="secondary" className="text-xs">Returned</Badge>
                        <p className="text-xs text-muted-foreground mt-1">{r.updated_at?.split('T')[0]}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center h-32 sm:h-48 text-muted-foreground">
                <div className="text-center">
                  <Clock className="w-8 h-8 sm:w-10 sm:h-10 mx-auto mb-3 text-green-500/40" />
                  <p className="text-xs sm:text-sm">No recent return activity.</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Activity Log */}
        <Card>
          <CardHeader><CardTitle className="font-display text-base sm:text-lg flex items-center gap-2"><Activity className="w-4 h-4" /> System Activity</CardTitle></CardHeader>
          <CardContent>
            {recentActivities.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {recentActivities.map((activity, idx) => (
                  <div key={idx} className="flex items-start gap-2 p-2 rounded-lg border border-border/50 hover:bg-muted/50 transition-colors">
                    <div className="text-lg shrink-0 mt-0.5">{getActivityIcon(activity.action_type)}</div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-foreground">{getActivityLabel(activity.action_type)}</p>
                      <p className="text-xs text-muted-foreground">{activity.table_name}</p>
                      <p className="text-xs text-muted-foreground/70 mt-0.5">
                        {new Date(activity.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-32 sm:h-48 text-muted-foreground">
                <div className="text-center">
                  <Activity className="w-8 h-8 sm:w-10 sm:h-10 mx-auto mb-3 text-primary/40" />
                  <p className="text-xs sm:text-sm">No recent system activity.</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
