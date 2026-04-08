import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Department { id: string; name: string; }
interface Level { id: string; name: string; department_id: string; }
interface ClassItem { id: string; name: string; level_id: string; }

const Return = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selDept, setSelDept] = useState('');
  const [selLevel, setSelLevel] = useState('');
  const [selClass, setSelClass] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentResults, setStudentResults] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetch = async () => {
      const [d, l, c] = await Promise.all([
        supabase.from('departments').select('id, name').order('name'),
        supabase.from('levels').select('id, name, department_id').order('name'),
        supabase.from('classes').select('id, name, level_id').order('name'),
      ]);
      setDepartments((d.data as Department[]) || []);
      setLevels((l.data as Level[]) || []);
      setClasses((c.data as ClassItem[]) || []);
    };
    fetch();
  }, []);

  const filteredLevels = levels.filter(l => l.department_id === selDept);
  const filteredClasses = classes.filter(c => c.level_id === selLevel);

  const searchStudents = async () => {
    if (!selClass) return;
    let query = supabase.from('students').select('*').eq('class_id', selClass);
    if (studentSearch) query = query.ilike('name', `%${studentSearch}%`);
    const { data } = await query.order('name');
    setStudentResults(data || []);
  };

  useEffect(() => { if (selClass) searchStudents(); }, [selClass, studentSearch]);

  const findBorrowed = async (student: any) => {
    setSelectedStudent(student);
    setLoading(true);
    const { data } = await supabase
      .from('borrowing_records')
      .select('*, books(title, author, id, available_copies), students(name)')
      .eq('student_id', student.id)
      .eq('status', 'active');
    setRecords(data || []);
    setLoading(false);
  };

  const handleReturn = async (record: any) => {
    await supabase.from('borrowing_records').update({
      status: 'returned',
    }).eq('id', record.id);
    await supabase.from('books').update({
      available_copies: (record.books?.available_copies || 0) + (record.quantity || 1),
    }).eq('id', record.books?.id);
    toast({ title: 'Returned', description: `"${record.books?.title}" (${record.quantity || 1} copies) has been returned.` });
    if (selectedStudent) findBorrowed(selectedStudent);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Return Book</h1>
        <p className="text-muted-foreground text-sm mt-1">Process book returns</p>
      </div>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="font-display text-base sm:text-lg">Find Student</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <Label className="text-xs">Department</Label>
              <Select value={selDept} onValueChange={v => { setSelDept(v); setSelLevel(''); setSelClass(''); setStudentResults([]); setSelectedStudent(null); setRecords([]); }}>
                <SelectTrigger><SelectValue placeholder="Dept" /></SelectTrigger>
                <SelectContent>{departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Level</Label>
              <Select value={selLevel} onValueChange={v => { setSelLevel(v); setSelClass(''); setStudentResults([]); setSelectedStudent(null); setRecords([]); }} disabled={!selDept}>
                <SelectTrigger><SelectValue placeholder="Level" /></SelectTrigger>
                <SelectContent>{filteredLevels.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Class</Label>
              <Select value={selClass} onValueChange={v => { setSelClass(v); setSelectedStudent(null); setRecords([]); }} disabled={!selLevel}>
                <SelectTrigger><SelectValue placeholder="Class" /></SelectTrigger>
                <SelectContent>{filteredClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          {selClass && (
            <div className="space-y-3">
              <Input placeholder="Search student by name..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} />
              <div className="max-h-40 overflow-y-auto space-y-1">
                {studentResults.map(s => (
                  <button key={s.id} onClick={() => findBorrowed(s)}
                    className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${selectedStudent?.id === s.id ? 'bg-primary/10 border border-primary/30' : 'hover:bg-accent border border-transparent'}`}>
                    <p className="font-medium text-foreground">{s.name}</p>
                    <p className="text-xs text-muted-foreground">ID: {s.student_id}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedStudent && (
        <Card>
          <CardHeader className="pb-3"><CardTitle className="font-display text-base sm:text-lg">Borrowed Books — {selectedStudent.name}</CardTitle></CardHeader>
          <CardContent>
            {records.length > 0 ? (
              <div className="space-y-3">
                {records.map(r => (
                  <div key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-4 rounded-lg border border-border">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground text-sm truncate">{r.books?.title}</p>
                      <p className="text-xs text-muted-foreground">By: {r.books?.author} • Qty: {r.quantity || 1}</p>
                      <p className="text-xs text-muted-foreground">Due: {r.due_date}</p>
                    </div>
                    <Button onClick={() => handleReturn(r)} size="sm" className="w-full sm:w-auto shrink-0">
                      <Check className="w-4 h-4 mr-1" /> Return
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm py-4">No borrowed books found for this student.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Return;
