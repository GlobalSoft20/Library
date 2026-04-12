import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRightLeft, GraduationCap, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { logActivity } from '@/hooks/useActivityLog';

interface Department { id: string; name: string; }
interface Level { id: string; name: string; department_id: string; }
interface ClassItem { id: string; name: string; level_id: string; }

type BorrowerType = 'student' | 'teacher';

const BorrowPage = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [borrowerType, setBorrowerType] = useState<BorrowerType>('student');
  const [selDept, setSelDept] = useState('');
  const [selLevel, setSelLevel] = useState('');
  const [selClass, setSelClass] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentResults, setStudentResults] = useState<any[]>([]);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherResults, setTeacherResults] = useState<any[]>([]);
  const [selectedBorrower, setSelectedBorrower] = useState<any>(null);
  const [bookSearch, setBookSearch] = useState('');
  const [books, setBooks] = useState<any[]>([]);
  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [borrowQuantity, setBorrowQuantity] = useState(1);
  const [currentUserId, setCurrentUserId] = useState('');
  const [activeRecords, setActiveRecords] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setCurrentUserId(user.id);

      const [departmentRes, levelRes, classRes] = await Promise.all([
        supabase.from('departments').select('id, name').order('name'),
        supabase.from('levels').select('id, name, department_id').order('name'),
        supabase.from('classes').select('id, name, level_id').order('name'),
      ]);

      setDepartments((departmentRes.data as Department[]) || []);
      setLevels((levelRes.data as Level[]) || []);
      setClasses((classRes.data as ClassItem[]) || []);
    };

    fetchData();
  }, []);

  const filteredLevels = levels.filter((level) => level.department_id === selDept);
  const filteredClasses = classes.filter((classItem) => classItem.level_id === selLevel);

  const clearBorrowerSelection = () => {
    setSelectedBorrower(null);
    setActiveRecords([]);
    setSelectedBook(null);
    setBookSearch('');
    setBooks([]);
    setBorrowQuantity(1);
  };

  useEffect(() => {
    clearBorrowerSelection();
    setSelDept('');
    setSelLevel('');
    setSelClass('');
    setStudentSearch('');
    setStudentResults([]);
    setTeacherSearch('');
    setTeacherResults([]);
  }, [borrowerType]);

  const fetchActiveRecords = async (borrower: any, type: BorrowerType) => {
    let query = (supabase.from('borrowing_records').select('*, books(title, author)') as any)
      .eq('status', 'active')
      .order('borrow_date', { ascending: false });

    query = type === 'student' ? query.eq('student_id', borrower.id) : query.eq('teacher_id', borrower.id);
    const { data } = await query;
    setActiveRecords(data || []);
  };

  useEffect(() => {
    const searchStudents = async () => {
      if (borrowerType !== 'student' || !selClass) return;

      let query = (supabase.from('students').select('*') as any).eq('class_id', selClass);
      if (studentSearch.trim()) query = query.ilike('name', `%${studentSearch}%`);
      const { data } = await query.order('name');
      setStudentResults(data || []);
    };

    searchStudents();
  }, [borrowerType, selClass, studentSearch]);

  useEffect(() => {
    const searchTeachers = async () => {
      if (borrowerType !== 'teacher') return;

      let query = ((supabase as any).from('teachers').select('*') as any).order('full_name');
      if (teacherSearch.trim()) {
        query = query.or(`full_name.ilike.%${teacherSearch}%,teacher_id.ilike.%${teacherSearch}%,department.ilike.%${teacherSearch}%`);
      }

      const { data } = await query.limit(50);
      setTeacherResults(data || []);
    };

    searchTeachers();
  }, [borrowerType, teacherSearch]);

  useEffect(() => {
    if (bookSearch.length <= 1) {
      setBooks([]);
      return;
    }

    (supabase.from('books').select('*') as any)
      .or(`title.ilike.%${bookSearch}%,author.ilike.%${bookSearch}%`)
      .gt('available_copies', 0)
      .order('title')
      .then(({ data }: any) => setBooks(data || []));
  }, [bookSearch]);

  const handleSelectBorrower = async (borrower: any) => {
    setSelectedBorrower(borrower);
    await fetchActiveRecords(borrower, borrowerType);
  };

  const handleBorrow = async () => {
    if (!selectedBorrower || !selectedBook) return;
    if (borrowQuantity < 1) {
      toast({ title: 'Error', description: 'Quantity must be at least 1', variant: 'destructive' });
      return;
    }
    if (borrowQuantity > selectedBook.available_copies) {
      toast({ title: 'Error', description: `Only ${selectedBook.available_copies} copies available`, variant: 'destructive' });
      return;
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);
    const borrowerName = borrowerType === 'student' ? selectedBorrower.name : selectedBorrower.full_name;
    const payload = {
      student_id: borrowerType === 'student' ? selectedBorrower.id : null,
      teacher_id: borrowerType === 'teacher' ? selectedBorrower.id : null,
      book_id: selectedBook.id,
      borrowed_by: currentUserId || null,
      quantity: borrowQuantity,
      borrow_date: new Date().toISOString(),
      due_date: dueDate.toISOString().split('T')[0],
      expected_return_date: dueDate.toISOString().split('T')[0],
      status: 'active',
    };

    const { data: borrowRecord, error: borrowError } = await ((supabase.from('borrowing_records').insert(payload as any).select().single() as any));
    if (borrowError) {
      toast({ title: 'Error', description: borrowError.message, variant: 'destructive' });
      return;
    }

    const { error: bookError } = await supabase
      .from('books')
      .update({ available_copies: selectedBook.available_copies - borrowQuantity })
      .eq('id', selectedBook.id);

    if (bookError) {
      toast({ title: 'Error', description: bookError.message, variant: 'destructive' });
      return;
    }

    await logActivity({
      actionType: 'borrow_created',
      tableName: 'borrowing_records',
      recordId: borrowRecord?.id,
      newData: {
        borrower_type: borrowerType,
        borrower_name: borrowerName,
        book_title: selectedBook.title,
        quantity: borrowQuantity,
      },
    });

    toast({ title: 'Success', description: `${borrowQuantity} copy(ies) of "${selectedBook.title}" borrowed by ${borrowerName}` });
    setSelectedBook(null);
    setBookSearch('');
    setBooks([]);
    setBorrowQuantity(1);
    await fetchActiveRecords(selectedBorrower, borrowerType);
  };

  const getDepartmentName = (id: string) => departments.find((department) => department.id === id)?.name || '';
  const getLevelName = (id: string) => levels.find((level) => level.id === id)?.name || '';
  const getClassName = (id: string) => classes.find((classItem) => classItem.id === id)?.name || '';

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Borrow Book</h1>
        <p className="text-muted-foreground text-sm mt-1">Borrow books for students or teachers and choose the quantity from available stock.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant={borrowerType === 'student' ? 'default' : 'outline'} size="sm" onClick={() => setBorrowerType('student')}>
          <Users className="w-4 h-4 mr-2" /> Student
        </Button>
        <Button variant={borrowerType === 'teacher' ? 'default' : 'outline'} size="sm" onClick={() => setBorrowerType('teacher')}>
          <GraduationCap className="w-4 h-4 mr-2" /> Teacher
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base sm:text-lg">1. Find {borrowerType === 'student' ? 'Student' : 'Teacher'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {borrowerType === 'student' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <Label className="text-xs">Department</Label>
                    <Select value={selDept} onValueChange={(value) => { setSelDept(value); setSelLevel(''); setSelClass(''); setStudentResults([]); clearBorrowerSelection(); }}>
                      <SelectTrigger><SelectValue placeholder="Dept" /></SelectTrigger>
                      <SelectContent>{departments.map((department) => <SelectItem key={department.id} value={department.id}>{department.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Level</Label>
                    <Select value={selLevel} onValueChange={(value) => { setSelLevel(value); setSelClass(''); setStudentResults([]); clearBorrowerSelection(); }} disabled={!selDept}>
                      <SelectTrigger><SelectValue placeholder="Level" /></SelectTrigger>
                      <SelectContent>{filteredLevels.map((level) => <SelectItem key={level.id} value={level.id}>{level.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Class</Label>
                    <Select value={selClass} onValueChange={(value) => { setSelClass(value); clearBorrowerSelection(); }} disabled={!selLevel}>
                      <SelectTrigger><SelectValue placeholder="Class" /></SelectTrigger>
                      <SelectContent>{filteredClasses.map((classItem) => <SelectItem key={classItem.id} value={classItem.id}>{classItem.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                {selClass && (
                  <div className="space-y-3">
                    <Input placeholder="Search student by name..." value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} />
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {studentResults.map((student) => (
                        <button
                          key={student.id}
                          onClick={() => handleSelectBorrower(student)}
                          className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${selectedBorrower?.id === student.id ? 'bg-primary/10 border border-primary/30' : 'hover:bg-accent border border-transparent'}`}
                        >
                          <p className="font-medium text-foreground">{student.name}</p>
                          <p className="text-xs text-muted-foreground">ID: {student.student_id}</p>
                        </button>
                      ))}
                      {studentResults.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No students found</p>}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3">
                <Input placeholder="Search teacher by name, ID, or department..." value={teacherSearch} onChange={(event) => setTeacherSearch(event.target.value)} />
                <div className="max-h-64 overflow-y-auto space-y-1">
                  {teacherResults.map((teacher) => (
                    <button
                      key={teacher.id}
                      onClick={() => handleSelectBorrower(teacher)}
                      className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${selectedBorrower?.id === teacher.id ? 'bg-primary/10 border border-primary/30' : 'hover:bg-accent border border-transparent'}`}
                    >
                      <p className="font-medium text-foreground">{teacher.full_name}</p>
                      <p className="text-xs text-muted-foreground">ID: {teacher.teacher_id}{teacher.department ? ` • ${teacher.department}` : ''}</p>
                    </button>
                  ))}
                  {teacherResults.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No teachers found</p>}
                </div>
              </div>
            )}

            {selectedBorrower && (
              <div className="p-3 rounded-lg bg-accent border border-primary/20">
                {borrowerType === 'student' ? (
                  <>
                    <p className="font-semibold text-foreground text-sm">{selectedBorrower.name}</p>
                    <p className="text-xs text-muted-foreground">
                      ID: {selectedBorrower.student_id} • {getDepartmentName(selectedBorrower.department_id)} • {getLevelName(selectedBorrower.level_id)} {getClassName(selectedBorrower.class_id)}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold text-foreground text-sm">{selectedBorrower.full_name}</p>
                    <p className="text-xs text-muted-foreground">
                      ID: {selectedBorrower.teacher_id}{selectedBorrower.department ? ` • ${selectedBorrower.department}` : ''}{selectedBorrower.subject ? ` • ${selectedBorrower.subject}` : ''}
                    </p>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="font-display text-base sm:text-lg">2. Search Book and Quantity</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="Search book by title or author..." value={bookSearch} onChange={(event) => setBookSearch(event.target.value)} />
            <div className="max-h-48 overflow-y-auto space-y-2">
              {books.map((book) => (
                <button
                  key={book.id}
                  onClick={() => { setSelectedBook(book); setBorrowQuantity(1); }}
                  className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${selectedBook?.id === book.id ? 'bg-primary/10 border border-primary/30' : 'hover:bg-accent border border-transparent'}`}
                >
                  <p className="font-medium text-foreground">{book.title}</p>
                  <p className="text-xs text-muted-foreground">by {book.author} • {book.available_copies} available</p>
                </button>
              ))}
            </div>

            {selectedBook && (
              <div className="space-y-3 p-3 rounded-lg bg-accent border border-primary/20">
                <div>
                  <Label htmlFor="quantity" className="text-sm">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    max={selectedBook.available_copies}
                    value={borrowQuantity}
                    onChange={(event) => setBorrowQuantity(Math.max(1, parseInt(event.target.value, 10) || 1))}
                    className="mt-2"
                  />
                  <p className="text-xs text-muted-foreground mt-1">{selectedBook.available_copies} copies available in stock</p>
                </div>
              </div>
            )}

            {selectedBorrower && selectedBook && (
              <Button onClick={handleBorrow} className="w-full">
                <ArrowRightLeft className="w-4 h-4 mr-2" /> Confirm Borrow
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {selectedBorrower && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base sm:text-lg">
              Current Borrowed Books - {borrowerType === 'student' ? selectedBorrower.name : selectedBorrower.full_name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeRecords.length > 0 ? (
              <div className="space-y-3">
                {activeRecords.map((record) => (
                  <div key={record.id} className="rounded-lg border border-border p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-foreground text-sm">{record.books?.title}</p>
                      <p className="text-xs text-muted-foreground">By: {record.books?.author} • Qty: {record.quantity || 1}</p>
                      <p className="text-xs text-muted-foreground">Due: {record.due_date}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">Borrowed: {record.borrow_date?.split('T')[0]}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground py-4">No active books for this {borrowerType} yet.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default BorrowPage;
