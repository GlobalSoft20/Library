import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Check, Users, GraduationCap } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { logActivity } from '@/hooks/useActivityLog';

interface Department { id: string; name: string; }
interface Level { id: string; name: string; department_id: string; }
interface ClassItem { id: string; name: string; level_id: string; }

type BorrowerType = 'student' | 'teacher';

const Return = () => {
  const [borrowerType, setBorrowerType] = useState<BorrowerType>('student');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selDept, setSelDept] = useState('');
  const [selLevel, setSelLevel] = useState('');
  const [selClass, setSelClass] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentResults, setStudentResults] = useState<any[]>([]);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherResults, setTeacherResults] = useState<any[]>([]);
  const [selectedBorrower, setSelectedBorrower] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setCurrentUserId(user.id);

      const [d, l, c] = await Promise.all([
        supabase.from('departments').select('id, name').order('name'),
        supabase.from('levels').select('id, name, department_id').order('name'),
        supabase.from('classes').select('id, name, level_id').order('name'),
      ]);
      setDepartments((d.data as Department[]) || []);
      setLevels((l.data as Level[]) || []);
      setClasses((c.data as ClassItem[]) || []);
    };
    fetchData();
  }, []);

  const filteredLevels = levels.filter(l => l.department_id === selDept);
  const filteredClasses = classes.filter(c => c.level_id === selLevel);

  useEffect(() => {
    setSelectedBorrower(null);
    setRecords([]);
    setSelDept('');
    setSelLevel('');
    setSelClass('');
    setStudentSearch('');
    setStudentResults([]);
    setTeacherSearch('');
    setTeacherResults([]);
  }, [borrowerType]);

  useEffect(() => {
    const searchStudents = async () => {
      if (borrowerType !== 'student' || !selClass) return;
      let query = supabase.from('students').select('*').eq('class_id', selClass);
      if (studentSearch) query = query.ilike('name', `%${studentSearch}%`);
      const { data } = await query.order('name');
      setStudentResults(data || []);
    };
    searchStudents();
  }, [borrowerType, selClass, studentSearch]);

  useEffect(() => {
    const searchTeachers = async () => {
      if (borrowerType !== 'teacher') return;
      let query = (supabase.from('teachers').select('*') as any).order('full_name');
      if (teacherSearch.trim()) {
        query = query.or(`full_name.ilike.%${teacherSearch}%,teacher_id.ilike.%${teacherSearch}%`);
      }
      const { data } = await query.limit(50);
      setTeacherResults(data || []);
    };
    searchTeachers();
  }, [borrowerType, teacherSearch]);

  const findBorrowed = async (borrower: any) => {
    setSelectedBorrower(borrower);
    setLoading(true);
    const query = supabase
      .from('borrowing_records')
      .select('*, books(title, author, id, available_copies)')
      .eq('status', 'active')
      .order('borrow_date', { ascending: false });

    const finalQuery =
      borrowerType === 'student'
        ? query.eq('student_id', borrower.id)
        : query.eq('teacher_id', borrower.id);

    const { data } = await finalQuery;
    setRecords(data || []);
    setLoading(false);
  };

  const handleReturn = async (record: any) => {
    const borrowerName =
      borrowerType === 'student' ? selectedBorrower.name : selectedBorrower.full_name;

    await supabase.from('borrowing_records').update({
      status: 'returned',
    }).eq('id', record.id);

    await supabase.from('books').update({
      available_copies: (record.books?.available_copies || 0) + (record.quantity || 1),
    }).eq('id', record.books?.id);

    await logActivity({
      actionType: 'return_created',
      tableName: 'return_records',
      recordId: record.id,
      newData: {
        borrower_type: borrowerType,
        borrower_name: borrowerName,
        book_title: record.books?.title,
        quantity: record.quantity,
      },
    });

    toast({
      title: 'Returned',
      description: `"${record.books?.title}" (${record.quantity || 1} copies) has been returned.`,
    });
    if (selectedBorrower) findBorrowed(selectedBorrower);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Return Book</h1>
        <p className="text-muted-foreground text-sm mt-1">Process book returns from students or teachers</p>
      </div>

      <div className="flex gap-2">
        <Button
          variant={borrowerType === 'student' ? 'default' : 'outline'}
          onClick={() => setBorrowerType('student')}
          size="sm"
        >
          <Users className="w-4 h-4 mr-2" />
          Student
        </Button>
        <Button
          variant={borrowerType === 'teacher' ? 'default' : 'outline'}
          onClick={() => setBorrowerType('teacher')}
          size="sm"
        >
          <GraduationCap className="w-4 h-4 mr-2" />
          Teacher
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-base sm:text-lg">
            Find {borrowerType === 'student' ? 'Student' : 'Teacher'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {borrowerType === 'student' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <Label className="text-xs">Department</Label>
                  <Select
                    value={selDept}
                    onValueChange={v => {
                      setSelDept(v);
                      setSelLevel('');
                      setSelClass('');
                      setSelectedBorrower(null);
                      setRecords([]);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Dept" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map(d => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Level</Label>
                  <Select
                    value={selLevel}
                    onValueChange={v => {
                      setSelLevel(v);
                      setSelClass('');
                      setSelectedBorrower(null);
                      setRecords([]);
                    }}
                    disabled={!selDept}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Level" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredLevels.map(l => (
                        <SelectItem key={l.id} value={l.id}>
                          {l.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Class</Label>
                  <Select
                    value={selClass}
                    onValueChange={v => {
                      setSelClass(v);
                      setSelectedBorrower(null);
                      setRecords([]);
                    }}
                    disabled={!selLevel}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Class" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredClasses.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {selClass && (
                <div className="space-y-3">
                  <Input
                    placeholder="Search student by name..."
                    value={studentSearch}
                    onChange={e => setStudentSearch(e.target.value)}
                  />
                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {studentResults.map(s => (
                      <button
                        key={s.id}
                        onClick={() => findBorrowed(s)}
                        className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${
                          selectedBorrower?.id === s.id
                            ? 'bg-primary/10 border border-primary/30'
                            : 'hover:bg-accent border border-transparent'
                        }`}
                      >
                        <p className="font-medium text-foreground">{s.name}</p>
                        <p className="text-xs text-muted-foreground">ID: {s.student_id}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <Input
                placeholder="Search teacher by name or ID..."
                value={teacherSearch}
                onChange={e => setTeacherSearch(e.target.value)}
              />
              <div className="max-h-40 overflow-y-auto space-y-1">
                {teacherResults.map(t => (
                  <button
                    key={t.id}
                    onClick={() => findBorrowed(t)}
                    className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${
                      selectedBorrower?.id === t.id
                        ? 'bg-primary/10 border border-primary/30'
                        : 'hover:bg-accent border border-transparent'
                    }`}
                  >
                    <p className="font-medium text-foreground">{t.full_name}</p>
                    <p className="text-xs text-muted-foreground">ID: {t.teacher_id}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedBorrower && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base sm:text-lg">
              Borrowed Books —{' '}
              {borrowerType === 'student' ? selectedBorrower.name : selectedBorrower.full_name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground text-sm">Loading...</p>
            ) : records.length > 0 ? (
              <div className="space-y-3">
                {records.map(r => (
                  <div
                    key={r.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-4 rounded-lg border border-border"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground text-sm truncate">
                        {r.books?.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        By: {r.books?.author} • Qty: {r.quantity || 1}
                      </p>
                      <p className="text-xs text-muted-foreground">Due: {r.due_date}</p>
                    </div>
                    <Button onClick={() => handleReturn(r)} size="sm" className="w-full sm:w-auto shrink-0">
                      <Check className="w-4 h-4 mr-1" /> Return
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm py-4">
                No borrowed books found for this{' '}
                {borrowerType === 'student' ? 'student' : 'teacher'}.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Return;
