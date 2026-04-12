import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Search, Calendar as CalendarIcon, Users, User, ArrowRightLeft, RotateCcw, Download, GraduationCap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface Department { id: string; name: string; }
interface Level { id: string; name: string; department_id: string; }
interface ClassItem { id: string; name: string; level_id: string; }

type SearchMode = 'date' | 'class' | 'student' | 'teacher' | 'all';
type StatusFilter = 'all' | 'active' | 'returned';

const Reports = () => {
  const [mode, setMode] = useState<SearchMode>('all');
  const [startDate, setStartDate] = useState<Date | undefined>(new Date());
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selDept, setSelDept] = useState('');
  const [selLevel, setSelLevel] = useState('');
  const [selClass, setSelClass] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetch = async () => {
      const [d, l, c] = await Promise.all([
        (supabase.from('departments').select('id, name') as any).order('name'),
        (supabase.from('levels').select('id, name, department_id') as any).order('name'),
        (supabase.from('classes').select('id, name, level_id') as any).order('name'),
      ]);
      setDepartments((d.data as Department[]) || []);
      setLevels((l.data as Level[]) || []);
      setClasses((c.data as ClassItem[]) || []);
    };
    fetch();
  }, []);

  const filteredLevels = levels.filter(l => l.department_id === selDept);
  const filteredClasses = classes.filter(c => c.level_id === selLevel);

  const handleSearch = async () => {
    setLoading(true);
    setRecords([]);

    try {
      if (mode === 'date') {
        if (!startDate || !endDate) { 
          toast({ title: 'Select start and end dates', variant: 'destructive' }); 
          setLoading(false); 
          return; 
        }
        const start = format(startDate, 'yyyy-MM-dd');
        const end = format(endDate, 'yyyy-MM-dd');
        let query = (supabase
          .from('borrowing_records')
          .select('*, books(title, author), students(name, student_id)') as any)
          .gte('borrow_date', start)
          .lte('borrow_date', end)
          .order('created_at', { ascending: false });
        if (statusFilter !== 'all') query = query.eq('status', statusFilter);
        const { data } = await query;
        setRecords(data || []);
      } else if (mode === 'class') {
        if (!selClass) { 
          toast({ title: 'Select a class first', variant: 'destructive' }); 
          setLoading(false); 
          return; 
        }
        const { data: classStudents } = await (supabase.from('students').select('id') as any).eq('class_id', selClass);
        if (!classStudents || classStudents.length === 0) { 
          setRecords([]); 
          setLoading(false); 
          return; 
        }
        const ids = classStudents.map((s: any) => s.id);
        let query = (supabase
          .from('borrowing_records')
          .select('*, books(title, author), students(name, student_id)') as any)
          .in('student_id', ids)
          .order('borrow_date', { ascending: false });
        if (statusFilter !== 'all') query = query.eq('status', statusFilter);
        const { data } = await query;
        setRecords(data || []);
      } else if (mode === 'student') {
        if (!studentSearch.trim()) { 
          toast({ title: 'Enter student name or ID', variant: 'destructive' }); 
          setLoading(false); 
          return; 
        }
        const { data: students } = await (supabase
          .from('students')
          .select('id') as any)
          .or(`name.ilike.%${studentSearch}%,student_id.ilike.%${studentSearch}%`);
        if (!students || students.length === 0) {
          toast({ title: 'Not Found', description: 'No student found', variant: 'destructive' });
          setLoading(false); 
          return;
        }
        const ids = students.map((s: any) => s.id);
        let query = (supabase
          .from('borrowing_records')
          .select('*, books(title, author), students(name, student_id)') as any)
          .in('student_id', ids)
          .order('borrow_date', { ascending: false });
        if (statusFilter !== 'all') query = query.eq('status', statusFilter);
        const { data } = await query;
        setRecords(data || []);
      } else if (mode === 'teacher') {
        if (!teacherSearch.trim()) { 
          toast({ title: 'Enter teacher name or ID', variant: 'destructive' }); 
          setLoading(false); 
          return; 
        }
        const { data: teachers } = await (supabase
          .from('teachers')
          .select('id, full_name, teacher_id') as any)
          .or(`full_name.ilike.%${teacherSearch}%,teacher_id.ilike.%${teacherSearch}%`);
        if (!teachers || teachers.length === 0) {
          toast({ title: 'Not Found', description: 'No teacher found', variant: 'destructive' });
          setLoading(false); 
          return;
        }
        const ids = teachers.map((t: any) => t.id);
        let query = (supabase
          .from('borrowing_records')
          .select('*, books(title, author), teachers(full_name, teacher_id)') as any)
          .in('teacher_id', ids)
          .order('borrow_date', { ascending: false });
        if (statusFilter !== 'all') query = query.eq('status', statusFilter);
        const { data } = await query;
        setRecords(data || []);
      } else if (mode === 'all') {
        let query = (supabase
          .from('borrowing_records')
          .select('*, books(title, author), students(name, student_id)') as any)
          .order('created_at', { ascending: false })
          .limit(500);
        if (statusFilter !== 'all') query = query.eq('status', statusFilter);
        const { data } = await query;
        setRecords(data || []);
      }
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to fetch records', variant: 'destructive' });
    }
    setLoading(false);
  };

  const totalActive = records.filter(r => r.status === 'active').length;
  const totalReturned = records.filter(r => r.status === 'returned').length;

  const exportToCSV = () => {
    const headers = ['Name', 'ID', 'Type', 'Book Title', 'Author', 'Quantity', 'Borrow Date', 'Due Date', 'Status'];
    const rows = records.map(r => [
      r.students?.name || r.teachers?.full_name || 'Unknown',
      r.students?.student_id || r.teachers?.teacher_id || '',
      r.students ? 'Student' : 'Teacher',
      r.books?.title || '',
      r.books?.author || '',
      r.quantity || 1,
      r.borrow_date?.split('T')[0] || '',
      r.due_date || '',
      r.status === 'active' ? 'Borrowed' : 'Returned',
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `library-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Reports</h1>
        <p className="text-muted-foreground text-sm mt-1">Fetch library activity by date, class, student, or view all</p>
      </div>

      {/* Search Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        <Button variant={mode === 'all' ? 'default' : 'outline'} size="sm" onClick={() => { setMode('all'); setRecords([]); }}>
          All
        </Button>
        <Button variant={mode === 'date' ? 'default' : 'outline'} size="sm" onClick={() => { setMode('date'); setRecords([]); }}>
          <CalendarIcon className="w-4 h-4 mr-1" /> By Date
        </Button>
        <Button variant={mode === 'class' ? 'default' : 'outline'} size="sm" onClick={() => { setMode('class'); setRecords([]); }}>
          <Users className="w-4 h-4 mr-1" /> By Class
        </Button>
        <Button variant={mode === 'student' ? 'default' : 'outline'} size="sm" onClick={() => { setMode('student'); setRecords([]); }}>
          <User className="w-4 h-4 mr-1" /> By Student
        </Button>
        <Button variant={mode === 'teacher' ? 'default' : 'outline'} size="sm" onClick={() => { setMode('teacher'); setRecords([]); }}>
          <GraduationCap className="w-4 h-4 mr-1" /> By Teacher
        </Button>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        <Button variant={statusFilter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter('all')}>
          All Status
        </Button>
        <Button variant={statusFilter === 'active' ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter('active')}>
          <ArrowRightLeft className="w-4 h-4 mr-1" /> Borrowed Only
        </Button>
        <Button variant={statusFilter === 'returned' ? 'default' : 'outline'} size="sm" onClick={() => setStatusFilter('returned')}>
          <RotateCcw className="w-4 h-4 mr-1" /> Returned Only
        </Button>
      </div>

      {/* Search Controls */}
      <Card>
        <CardHeader className="pb-3"><CardTitle className="font-display text-base sm:text-lg">Search</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3">
            {mode === 'date' && (
              <div className="flex flex-col sm:flex-row gap-3">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full sm:w-52 justify-start text-left font-normal", !startDate && "text-muted-foreground")}>
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {startDate ? format(startDate, 'PPP') : 'Start date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={startDate} onSelect={setStartDate} initialFocus />
                  </PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full sm:w-52 justify-start text-left font-normal", !endDate && "text-muted-foreground")}>
                      <CalendarIcon className="w-4 h-4 mr-2" />
                      {endDate ? format(endDate, 'PPP') : 'End date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={endDate} onSelect={setEndDate} initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
            )}
            {mode === 'class' && (
              <div className="flex flex-col sm:flex-row gap-2">
                <Select value={selDept} onValueChange={v => { setSelDept(v); setSelLevel(''); setSelClass(''); }}>
                  <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Department" /></SelectTrigger>
                  <SelectContent>{departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={selLevel} onValueChange={v => { setSelLevel(v); setSelClass(''); }} disabled={!selDept}>
                  <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Level" /></SelectTrigger>
                  <SelectContent>{filteredLevels.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={selClass} onValueChange={setSelClass} disabled={!selLevel}>
                  <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Class" /></SelectTrigger>
                  <SelectContent>{filteredClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            {mode === 'student' && (
              <Input className="flex-1" placeholder="Search by student name or ID..." value={studentSearch}
                onChange={e => setStudentSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()} />
            )}
            {mode === 'teacher' && (
              <Input className="flex-1" placeholder="Search by teacher name or ID..." value={teacherSearch}
                onChange={e => setTeacherSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()} />
            )}
            <Button onClick={handleSearch} disabled={loading} className="w-full sm:w-auto">
              <Search className="w-4 h-4 mr-2" /> {mode === 'all' ? 'Fetch All' : 'Search'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      {records.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl sm:text-3xl font-display font-bold text-foreground">{records.length}</p>
              <p className="text-sm text-muted-foreground">Total Records</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl sm:text-3xl font-display font-bold text-green-600">{totalActive}</p>
              <p className="text-sm text-muted-foreground">Borrowed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl sm:text-3xl font-display font-bold text-blue-600">{totalReturned}</p>
              <p className="text-sm text-muted-foreground">Returned</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Export Button */}
      {records.length > 0 && (
        <Button onClick={exportToCSV} variant="outline" size="sm">
          <Download className="w-4 h-4 mr-2" /> Export to CSV
        </Button>
      )}

      {/* Results */}
      {records.length > 0 ? (
        <Card>
          <CardHeader className="pb-3"><CardTitle className="font-display text-base sm:text-lg">Activity Records</CardTitle></CardHeader>
          <CardContent className="p-0 sm:p-6">
            <div className="block sm:hidden space-y-3 p-4">
              {records.map(r => (
                <div key={r.id} className="p-3 rounded-lg border border-border space-y-1">
                  <p className="font-medium text-foreground text-sm">{r.students?.name || r.teachers?.full_name || 'Unknown'}</p>
                  <p className="text-xs text-muted-foreground">ID: {r.students?.student_id || r.teachers?.teacher_id}</p>
                  <p className="text-xs text-muted-foreground">Type: {r.students ? 'Student' : 'Teacher'}</p>
                  <p className="text-xs text-muted-foreground">{r.books?.title} by {r.books?.author}</p>
                  <p className="text-xs text-muted-foreground">Qty: {r.quantity || 1}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-muted-foreground">{r.borrow_date?.split('T')[0]} → {r.due_date || '—'}</span>
                    <Badge variant={r.status === 'returned' ? 'secondary' : 'destructive'} className="text-xs">
                      {r.status === 'returned' ? 'Returned' : 'Borrowed'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Name</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">ID</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Type</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Book</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Author</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Qty</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Borrowed</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Due Date</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(r => (
                    <tr key={r.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="p-3 text-sm font-medium text-foreground">{r.students?.name || r.teachers?.full_name || 'Unknown'}</td>
                      <td className="p-3 text-sm text-muted-foreground">{r.students?.student_id || r.teachers?.teacher_id}</td>
                      <td className="p-3 text-sm text-muted-foreground">{r.students ? 'Student' : 'Teacher'}</td>
                      <td className="p-3 text-sm text-muted-foreground">{r.books?.title}</td>
                      <td className="p-3 text-sm text-muted-foreground">{r.books?.author}</td>
                      <td className="p-3 text-sm text-muted-foreground">{r.quantity || 1}</td>
                      <td className="p-3 text-sm text-muted-foreground">{r.borrow_date?.split('T')[0]}</td>
                      <td className="p-3 text-sm text-muted-foreground">{r.due_date || '—'}</td>
                      <td className="p-3">
                        <Badge variant={r.status === 'returned' ? 'secondary' : 'destructive'}>
                          {r.status === 'returned' ? 'Returned' : 'Borrowed'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : !loading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 sm:py-16">
            <FileText className="w-12 h-12 text-primary/30 mb-4" />
            <p className="text-muted-foreground text-sm text-center">Select search mode and filter to fetch activity data.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Reports;
