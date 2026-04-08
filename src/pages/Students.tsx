import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Search, Users, Trash2, Upload, Filter, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf';
import pdfWorkerSrc from 'pdfjs-dist/legacy/build/pdf.worker.min.js?url';

GlobalWorkerOptions.workerSrc = pdfWorkerSrc;

interface Department { id: string; name: string; }
interface Level { id: string; name: string; department_id: string; }
interface ClassItem { id: string; name: string; level_id: string; }
interface Student {
  id: string;
  name: string;
  student_id: string;
  admission_number?: string;
  email?: string;
  phone?: string;
  department_id: string | null;
  level_id: string | null;
  class_id: string | null;
  class_level?: string;
  date_of_birth?: string;
  gender?: string;
  address?: string;
  parent_phone?: string;
  profile_picture?: string;
  is_active?: boolean;
  created_at: string;
  updated_at?: string;
}

type ViewMode = 'all' | 'class' | 'level' | 'department';

const generateStudentId = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `STU-${year}-${random}`;
};

const parseRowsFromText = (text: string) => {
  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [] as Array<{ name: string; student_id: string }>;

  const delimiter = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ',';
  const header = lines[0].toLowerCase();
  const dataLines = header.includes('name') || header.includes('student') ? lines.slice(1) : lines;

  return dataLines.map(line => {
    const parts = line.split(delimiter).map(part => part.trim()).filter(Boolean);
    return {
      name: parts[0] || '',
      student_id: parts[1] || generateStudentId(),
    };
  }).filter(row => row.name);
};

const parseRowsFromSheet = (sheet: XLSX.WorkSheet) => {
  const rows = XLSX.utils.sheet_to_json<any>(sheet, { header: 1, blankrows: false });
  if (rows.length === 0) return [] as Array<{ name: string; student_id: string }>;

  const firstRow = rows[0] as any[];
  const hasHeader = firstRow.some(cell => typeof cell === 'string' && /name|student/i.test(cell));
  const dataRows = hasHeader ? rows.slice(1) : rows;

  return dataRows.map((row: any[]) => {
    const name = typeof row[0] === 'string' ? row[0].trim() : '';
    const student_id = row[1] ? String(row[1]).trim() : generateStudentId();
    return { name, student_id };
  }).filter(row => row.name);
};

const parseUploadedFile = async (file: File) => {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (ext === 'csv') {
    const text = await file.text();
    return parseRowsFromText(text);
  }

  if (ext === 'xls' || ext === 'xlsx') {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    return parseRowsFromSheet(sheet);
  }

  if (ext === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    const { value } = await mammoth.extractRawText({ arrayBuffer });
    return parseRowsFromText(value);
  }

  if (ext === 'pdf') {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await getDocument({ data: arrayBuffer }).promise;
    let text = '';

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items
        .map(item => ('str' in item ? item.str : ''))
        .join(' ');
      text += `${pageText}\n`;
    }

    return parseRowsFromText(text);
  }

  throw new Error('Unsupported file type. Use CSV, XLSX, DOCX, or PDF.');
};

const Students = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [filterDept, setFilterDept] = useState<string>('all');
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [filterClass, setFilterClass] = useState<string>('all');
  const [form, setForm] = useState({ name: '', department_id: '', level_id: '', class_id: '' });
  const [uploadDept, setUploadDept] = useState('');
  const [uploadLevel, setUploadLevel] = useState('');
  const [uploadClass, setUploadClass] = useState('');
  const [previewData, setPreviewData] = useState<Array<{ name: string; student_id: string }>>([]);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    const [sRes, dRes, lRes, cRes] = await Promise.all([
      supabase.from('students').select('*').order('name'),
      supabase.from('departments').select('id, name').order('name'),
      supabase.from('levels').select('id, name, department_id').order('name'),
      supabase.from('classes').select('id, name, level_id').order('name'),
    ]);
    setStudents((sRes.data as unknown as Student[]) || []);
    setDepartments((dRes.data as Department[]) || []);
    setLevels((lRes.data as Level[]) || []);
    setClasses((cRes.data as ClassItem[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleAdd = async () => {
    if (!form.name) { toast({ title: 'Error', description: 'Name is required', variant: 'destructive' }); return; }
    const studentId = generateStudentId();
    const { error } = await supabase.from('students').insert({
      name: form.name, student_id: studentId,
      department_id: form.department_id || null, level_id: form.level_id || null, class_id: form.class_id || null,
    } as any);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Success', description: `Student added with ID: ${studentId}` });
    setForm({ name: '', department_id: '', level_id: '', class_id: '' });
    setDialogOpen(false);
    fetchData();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadDept || !uploadLevel || !uploadClass) {
      toast({ title: 'Error', description: 'Select department, level, and class first', variant: 'destructive' }); return;
    }

    try {
      const parsedRows = await parseUploadedFile(file);
      if (parsedRows.length === 0) {
        toast({ title: 'Error', description: 'No valid student data found', variant: 'destructive' });
        return;
      }

      setPreviewData(parsedRows);
      setPreviewDialogOpen(true);
    } catch (uploadError: any) {
      toast({ title: 'Upload Error', description: uploadError?.message || 'Could not parse the file', variant: 'destructive' });
    }
  };

  const confirmUpload = async () => {
    const rows = previewData.map(row => ({
      ...row,
      department_id: uploadDept,
      level_id: uploadLevel,
      class_id: uploadClass,
    }));

    const { error } = await supabase.from('students').insert(rows as any);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Success', description: `${rows.length} students added!` });
    setPreviewDialogOpen(false);
    setUploadDialogOpen(false);
    setPreviewData([]);
    setUploadDept('');
    setUploadLevel('');
    setUploadClass('');
    fetchData();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('students').delete().eq('id', id);
    fetchData();
  };

  const getDeptName = (id: string | null) => departments.find(d => d.id === id)?.name || '-';
  const getLevelName = (id: string | null) => levels.find(l => l.id === id)?.name || '-';
  const getClassName = (id: string | null) => classes.find(c => c.id === id)?.name || '-';

  const formLevels = levels.filter(l => l.department_id === form.department_id);
  const formClasses = classes.filter(c => c.level_id === form.level_id);
  const uploadLevels = levels.filter(l => l.department_id === uploadDept);
  const uploadClasses = classes.filter(c => c.level_id === uploadLevel);

  const filtered = students.filter(s => {
    if (filterDept !== 'all' && s.department_id !== filterDept) return false;
    if (filterLevel !== 'all' && s.level_id !== filterLevel) return false;
    if (filterClass !== 'all' && s.class_id !== filterClass) return false;
    if (search) {
      const q = search.toLowerCase();
      return s.name.toLowerCase().includes(q) || s.student_id.toLowerCase().includes(q);
    }
    return true;
  });

  const filterLevelsOptions = levels.filter(l => filterDept === 'all' || l.department_id === filterDept);
  const filterClassesOptions = classes.filter(c => filterLevel === 'all' || c.level_id === filterLevel);

  const renderDepartmentView = () => {
    return departments.map(dept => {
      const deptLevels = levels.filter(l => l.department_id === dept.id);
      const deptStudents = students.filter(s => s.department_id === dept.id);
      if (deptStudents.length === 0) return null;

      return (
        <Card key={dept.id} className="mb-4">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base sm:text-lg flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="text-primary border-primary">{dept.name}</Badge>
              <span className="text-sm text-muted-foreground">({deptStudents.length} students)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {deptLevels.map(level => {
              const levelClasses = classes.filter(c => c.level_id === level.id);
              const levelStudents = students.filter(s => s.level_id === level.id);
              if (levelStudents.length === 0) return null;

              return (
                <div key={level.id} className="ml-2 sm:ml-4 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="font-medium text-foreground text-sm">{level.name}</span>
                  </div>
                  <div className="ml-4 sm:ml-6 flex flex-wrap gap-2 mb-2">
                    {levelClasses.map(cls => {
                      const classStudents = students.filter(s => s.class_id === cls.id);
                      return (
                        <Button key={cls.id} variant="outline" size="sm"
                          onClick={() => { setViewMode('all'); setFilterDept(dept.id); setFilterLevel(level.id); setFilterClass(cls.id); }}>
                          {cls.name} ({classStudents.length})
                        </Button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      );
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Students</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage registered students</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
            <DialogTrigger asChild><Button variant="outline" size="sm"><Upload className="w-4 h-4 sm:mr-2" /><span className="hidden sm:inline">Upload CSV</span></Button></DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle className="font-display">Upload Student List</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-4">
                <p className="text-sm text-muted-foreground">Supported files: CSV, Excel, DOCX, PDF. First column should contain student names; second column may contain IDs.</p>
                <div><Label>Department</Label>
                  <Select value={uploadDept} onValueChange={v => { setUploadDept(v); setUploadLevel(''); setUploadClass(''); }}>
                    <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent>{departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Level</Label>
                  <Select value={uploadLevel} onValueChange={v => { setUploadLevel(v); setUploadClass(''); }} disabled={!uploadDept}>
                    <SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger>
                    <SelectContent>{uploadLevels.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Class</Label>
                  <Select value={uploadClass} onValueChange={setUploadClass} disabled={!uploadLevel}>
                    <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                    <SelectContent>{uploadClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <input type="file" accept=".csv,.xls,.xlsx,.pdf,.doc,.docx" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
                  <Button onClick={() => fileInputRef.current?.click()} className="w-full" disabled={!uploadClass}>
                    <Upload className="w-4 h-4 mr-2" /> Choose file
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle className="font-display">Review Students ({previewData.length})</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="border rounded p-4 max-h-60 overflow-y-auto">
                  <div className="space-y-2">
                    {previewData.map((student, idx) => (
                      <div key={idx} className="text-sm p-2 bg-muted rounded flex justify-between">
                        <span>{student.name}</span>
                        <span className="text-xs text-muted-foreground">{student.student_id}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => { setPreviewDialogOpen(false); setPreviewData([]); }}>Cancel</Button>
                  <Button onClick={confirmUpload}>Save {previewData.length} Students</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 sm:mr-2" /><span className="hidden sm:inline">Add Student</span></Button></DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle className="font-display">Add New Student</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-4">
                <div><Label>Full Name</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <p className="text-xs text-muted-foreground">Student ID will be auto-generated.</p>
                <div><Label>Department</Label>
                  <Select value={form.department_id} onValueChange={v => setForm({ ...form, department_id: v, level_id: '', class_id: '' })}>
                    <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent>{departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Level</Label>
                  <Select value={form.level_id} onValueChange={v => setForm({ ...form, level_id: v, class_id: '' })} disabled={!form.department_id}>
                    <SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger>
                    <SelectContent>{formLevels.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Class</Label>
                  <Select value={form.class_id} onValueChange={v => setForm({ ...form, class_id: v })} disabled={!form.level_id}>
                    <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                    <SelectContent>{formClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <Button onClick={handleAdd} className="w-full">Add Student</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* View Mode Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button variant={viewMode === 'all' ? 'default' : 'outline'} size="sm" onClick={() => { setViewMode('all'); setFilterDept('all'); setFilterLevel('all'); setFilterClass('all'); }}>
          <Users className="w-4 h-4 mr-1" /> All
        </Button>
        <Button variant={viewMode === 'class' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('class')}>
          <Filter className="w-4 h-4 mr-1" /> Class
        </Button>
        <Button variant={viewMode === 'level' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('level')}>
          <Filter className="w-4 h-4 mr-1" /> Level
        </Button>
        <Button variant={viewMode === 'department' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('department')}>
          <Filter className="w-4 h-4 mr-1" /> Dept
        </Button>
      </div>

      {viewMode === 'department' ? (
        <div>{renderDepartmentView()}</div>
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Search students..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            {(viewMode === 'class' || viewMode === 'level') && (
              <Select value={filterDept} onValueChange={v => { setFilterDept(v); setFilterLevel('all'); setFilterClass('all'); }}>
                <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Department" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            {(viewMode === 'class' || viewMode === 'level') && (
              <Select value={filterLevel} onValueChange={v => { setFilterLevel(v); setFilterClass('all'); }}>
                <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Level" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  {filterLevelsOptions.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            {viewMode === 'class' && (
              <Select value={filterClass} onValueChange={setFilterClass}>
                <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Class" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  {filterClassesOptions.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </div>

          {loading ? (
            <div className="space-y-2">{[1, 2, 3].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}</div>
          ) : filtered.length === 0 ? (
            <Card><CardContent className="flex flex-col items-center justify-center py-16">
              <Users className="w-12 h-12 text-primary/30 mb-4" />
              <p className="text-muted-foreground">No students found.</p>
            </CardContent></Card>
          ) : (
            <>
              {/* Mobile card view */}
              <div className="block sm:hidden space-y-3">
                {filtered.map(s => (
                  <Card key={s.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground truncate">{s.name}</p>
                          <p className="text-xs text-muted-foreground">ID: {s.student_id}</p>
                          <div className="flex flex-wrap gap-1 mt-2">
                            <Badge variant="outline" className="text-xs">{getDeptName(s.department_id)}</Badge>
                            <Badge variant="outline" className="text-xs">{getLevelName(s.level_id)}</Badge>
                            <Badge variant="secondary" className="text-xs">{getClassName(s.class_id)}</Badge>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleDelete(s.id)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              {/* Desktop table */}
              <Card className="hidden sm:block">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Student ID</TableHead>
                          <TableHead>Department</TableHead>
                          <TableHead>Level</TableHead>
                          <TableHead>Class</TableHead>
                          <TableHead className="w-12"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filtered.map(s => (
                          <TableRow key={s.id}>
                            <TableCell className="font-medium">{s.name}</TableCell>
                            <TableCell>{s.student_id}</TableCell>
                            <TableCell>{getDeptName(s.department_id)}</TableCell>
                            <TableCell>{getLevelName(s.level_id)}</TableCell>
                            <TableCell>{getClassName(s.class_id)}</TableCell>
                            <TableCell>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(s.id)}>
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default Students;
