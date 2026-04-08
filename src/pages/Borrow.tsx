import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowRightLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Department { id: string; name: string; }
interface Level { id: string; name: string; department_id: string; }
interface ClassItem { id: string; name: string; level_id: string; }

const Borrow = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selDept, setSelDept] = useState('');
  const [selLevel, setSelLevel] = useState('');
  const [selClass, setSelClass] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentResults, setStudentResults] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [bookSearch, setBookSearch] = useState('');
  const [books, setBooks] = useState<any[]>([]);
  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [borrowQuantity, setBorrowQuantity] = useState(1);
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const { toast } = useToast();

  useEffect(() => {
    const fetch = async () => {
      const { data: { user } } = await supabase.auth.getUser();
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
    fetch();
  }, []);

  const filteredLevels = levels.filter(l => l.department_id === selDept);
  const filteredClasses = classes.filter(c => c.level_id === selLevel);

  const searchStudents = async () => {
    if (!selClass) { toast({ title: 'Select class first', variant: 'destructive' }); return; }
    let query = (supabase.from('students').select('*') as any).eq('class_id', selClass);
    if (studentSearch) query = query.ilike('name', `%${studentSearch}%`);
    const { data } = await query.order('name');
    setStudentResults(data || []);
  };

  useEffect(() => {
    if (selClass) searchStudents();
  }, [selClass, studentSearch]);

  useEffect(() => {
    if (bookSearch.length > 1) {
      supabase.from('books').select('*').ilike('title', `%${bookSearch}%`).gt('available_copies', 0)
        .then(({ data }) => setBooks(data || []));
    } else { setBooks([]); }
  }, [bookSearch]);

  const handleBorrow = async () => {
    if (!selectedStudent || !selectedBook) return;
    if (borrowQuantity < 1) { toast({ title: 'Error', description: 'Quantity must be at least 1', variant: 'destructive' }); return; }
    if (borrowQuantity > selectedBook.available_copies) { toast({ title: 'Error', description: `Only ${selectedBook.available_copies} copies available`, variant: 'destructive' }); return; }
    
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);
    
    try {
      // Start transaction - insert borrow record
      const { data: borrowData, error: borrowError } = await (supabase.from('borrowing_records').insert({
        student_id: selectedStudent.id,
        book_id: selectedBook.id,
        borrowed_by: null,
        quantity: borrowQuantity,
        borrow_date: new Date().toISOString(),
        due_date: dueDate.toISOString().split('T')[0],
        status: 'active',
      } as any).select() as any);
      
      if (borrowError) {
        console.error('Borrow error:', borrowError);
        toast({ title: 'Error', description: `Failed to save borrow: ${borrowError.message}`, variant: 'destructive' });
        return;
      }

      if (!borrowData || borrowData.length === 0) {
        toast({ title: 'Error', description: 'Borrow record was not created', variant: 'destructive' });
        return;
      }

      // Update book availability
      const { error: updateError } = await supabase.from('books').update({ 
        available_copies: selectedBook.available_copies - borrowQuantity 
      }).eq('id', selectedBook.id);
      
      if (updateError) {
        console.error('Update error:', updateError);
        toast({ title: 'Error', description: `Failed to update book: ${updateError.message}`, variant: 'destructive' });
        return;
      }

      toast({ title: 'Success', description: `${borrowQuantity} copy(ies) of "${selectedBook.title}" borrowed by ${selectedStudent.name}` });
      setSelectedStudent(null); 
      setSelectedBook(null); 
      setBookSearch(''); 
      setBooks([]); 
      setBorrowQuantity(1);
    } catch (err: any) {
      console.error('Unexpected error:', err);
      toast({ title: 'Error', description: err?.message || 'An unexpected error occurred', variant: 'destructive' });
    }
  };

  const deptName = (id: string) => departments.find(d => d.id === id)?.name || '';
  const levelName = (id: string) => levels.find(l => l.id === id)?.name || '';
  const clsName = (id: string) => classes.find(c => c.id === id)?.name || '';

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Borrow Book</h1>
        <p className="text-muted-foreground text-sm mt-1">Record a new book borrowing</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="font-display text-base sm:text-lg">1. Find Student</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <Label className="text-xs">Department</Label>
                <Select value={selDept} onValueChange={v => { setSelDept(v); setSelLevel(''); setSelClass(''); setStudentResults([]); setSelectedStudent(null); }}>
                  <SelectTrigger><SelectValue placeholder="Dept" /></SelectTrigger>
                  <SelectContent>{departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Level</Label>
                <Select value={selLevel} onValueChange={v => { setSelLevel(v); setSelClass(''); setStudentResults([]); setSelectedStudent(null); }} disabled={!selDept}>
                  <SelectTrigger><SelectValue placeholder="Level" /></SelectTrigger>
                  <SelectContent>{filteredLevels.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Class</Label>
                <Select value={selClass} onValueChange={v => { setSelClass(v); setSelectedStudent(null); }} disabled={!selLevel}>
                  <SelectTrigger><SelectValue placeholder="Class" /></SelectTrigger>
                  <SelectContent>{filteredClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            {selClass && (
              <div className="space-y-3">
                <Input placeholder="Search student by name..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} />
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {studentResults.map(s => (
                    <button key={s.id} onClick={() => setSelectedStudent(s)}
                      className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${selectedStudent?.id === s.id ? 'bg-primary/10 border border-primary/30' : 'hover:bg-accent border border-transparent'}`}>
                      <p className="font-medium text-foreground">{s.name}</p>
                      <p className="text-xs text-muted-foreground">ID: {s.student_id}</p>
                    </button>
                  ))}
                  {studentResults.length === 0 && selClass && <p className="text-sm text-muted-foreground text-center py-4">No students found</p>}
                </div>
              </div>
            )}

            {selectedStudent && (
              <div className="p-3 rounded-lg bg-accent border border-primary/20">
                <p className="font-semibold text-foreground text-sm">{selectedStudent.name}</p>
                <p className="text-xs text-muted-foreground">
                  {deptName(selectedStudent.department_id)} — {levelName(selectedStudent.level_id)} {clsName(selectedStudent.class_id)}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="font-display text-base sm:text-lg">2. Select Book</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="Search book by name..." value={bookSearch} onChange={e => setBookSearch(e.target.value)} />
            <div className="max-h-48 overflow-y-auto space-y-2">
              {books.map(book => (
                <button key={book.id} onClick={() => { setSelectedBook(book); setBorrowQuantity(1); }}
                  className={`w-full text-left p-3 rounded-lg text-sm transition-colors ${selectedBook?.id === book.id ? 'bg-primary/10 border border-primary/30' : 'hover:bg-accent border border-transparent'}`}>
                  <p className="font-medium text-foreground">{book.title}</p>
                  <p className="text-xs text-muted-foreground">by {book.author} — {book.available_copies} available</p>
                </button>
              ))}
            </div>
            {selectedBook && (
              <div className="space-y-3 p-3 rounded-lg bg-accent border border-primary/20">
                <div>
                  <Label htmlFor="quantity" className="text-sm">How many copies do you want to borrow?</Label>
                  <Input 
                    id="quantity"
                    type="number" 
                    min="1" 
                    max={selectedBook.available_copies}
                    value={borrowQuantity}
                    onChange={e => setBorrowQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="mt-2"
                  />
                  <p className="text-xs text-muted-foreground mt-1">{selectedBook.available_copies} available</p>
                </div>
              </div>
            )}
            {selectedStudent && selectedBook && (
              <Button onClick={handleBorrow} className="w-full">
                <ArrowRightLeft className="w-4 h-4 mr-2" /> Confirm Borrow
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Borrow;
