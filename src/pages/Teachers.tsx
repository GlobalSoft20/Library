import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { GraduationCap, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { logActivity } from '@/hooks/useActivityLog';

interface Teacher {
  id: string;
  teacher_id: string;
  full_name: string;
  email?: string | null;
  phone?: string | null;
  subject?: string | null;
  is_active?: boolean;
  created_at: string;
}

const generateTeacherId = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `TCH-${year}-${random}`;
};

const Teachers = () => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    subject: '',
  });
  const { toast } = useToast();

  const fetchTeacherBorrowingData = async () => {
    setLoading(true);
    try {
      // First, fetch all teachers without any relations
      const { data: teachersData, error: teachersError } = await (supabase as any)
        .from('teachers')
        .select('id, teacher_id, full_name, email, phone, subject, is_active, created_at')
        .eq('is_active', true)
        .order('full_name');

      if (teachersError) {
        console.error('Teachers fetch error:', teachersError);
        // Even if this fails, try to continue
        setTeachers([]);
      } else {
        setTeachers(teachersData || []);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      toast({ title: 'Error', description: 'Failed to load teachers', variant: 'destructive' });
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTeacherBorrowingData();
  }, []);

  const handleAdd = async () => {
    if (!form.full_name.trim()) {
      toast({ title: 'Error', description: 'Teacher name is required', variant: 'destructive' });
      return;
    }

    setSaving(true);
    const teacherPayload = {
      teacher_id: generateTeacherId(),
      full_name: form.full_name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      subject: form.subject.trim() || null,
      is_active: true,
    };

    const { data, error } = await ((supabase as any).from('teachers').insert(teacherPayload).select().single() as Promise<any>);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      setSaving(false);
      return;
    }

    await logActivity({
      actionType: 'teacher_added',
      tableName: 'teachers',
      recordId: data?.id,
      newData: teacherPayload,
    });

    toast({ title: 'Success', description: `Teacher added with ID: ${teacherPayload.teacher_id}` });
    setForm({ full_name: '', email: '', phone: '', subject: '' });
    setDialogOpen(false);
    setSaving(false);
    fetchTeacherBorrowingData();
  };

  const handleDelete = async (teacher: Teacher) => {
    const { error } = await (supabase as any).from('teachers').delete().eq('id', teacher.id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }

    await logActivity({
      actionType: 'teacher_deleted',
      tableName: 'teachers',
      recordId: teacher.id,
      oldData: teacher,
    });

    toast({ title: 'Deleted', description: `${teacher.full_name} was removed.` });
    fetchTeacherBorrowingData();
  };

  const filteredTeachers = teachers.filter((teacher) => {
    if (!search.trim()) return true;
    const query = search.toLowerCase();
    return (
      teacher.full_name.toLowerCase().includes(query) ||
      teacher.teacher_id.toLowerCase().includes(query) ||
      (teacher.subject || '').toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Teachers</h1>
          <p className="text-muted-foreground text-sm mt-1">Add teachers manually and track their book borrowing.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Add Teacher</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">Add Teacher</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Full Name</Label>
                <Input value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} />
              </div>
              <div>
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </div>
              <div>
                <Label>Phone</Label>
                <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
              </div>
              <div>
                <Label>Subject</Label>
                <Input value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} />
              </div>
              <p className="text-xs text-muted-foreground">Teacher ID will be generated automatically.</p>
              <Button onClick={handleAdd} className="w-full" disabled={saving}>
                Add Teacher
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative w-full sm:max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input className="pl-10" placeholder="Search teacher name or ID..." value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>

      {loading ? (
        <div className="space-y-2">{[1, 2, 3].map((item) => <div key={item} className="h-14 rounded bg-muted animate-pulse" />)}</div>
      ) : filteredTeachers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <GraduationCap className="w-12 h-12 text-primary/30 mb-4" />
            <p className="text-muted-foreground">No teachers found.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="block sm:hidden space-y-3">
            {filteredTeachers.map((teacher) => (
              <Card key={teacher.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{teacher.full_name}</p>
                      <p className="text-xs text-muted-foreground">ID: {teacher.teacher_id}</p>
                      {teacher.subject && <p className="text-xs text-muted-foreground">Subject: {teacher.subject}</p>}
                      {(teacher.email || teacher.phone) && (
                        <p className="text-xs text-muted-foreground">{teacher.email || teacher.phone}</p>
                      )}
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleDelete(teacher)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="hidden sm:block">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Teacher ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTeachers.map((teacher) => (
                      <TableRow key={teacher.id}>
                        <TableCell>{teacher.teacher_id}</TableCell>
                        <TableCell className="font-medium">{teacher.full_name}</TableCell>
                        <TableCell>{teacher.subject || '-'}</TableCell>
                        <TableCell>{teacher.email || '-'}</TableCell>
                        <TableCell>{teacher.phone || '-'}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(teacher)}>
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
    </div>
  );
};

export default Teachers;
