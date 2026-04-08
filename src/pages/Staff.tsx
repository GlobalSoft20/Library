import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Trash2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

interface StaffMember {
  id: string;
  staff_id: string;
  full_name: string;
  email?: string;
  phone?: string;
  position: string;
  department?: string;
  date_of_joining?: string;
  is_active: boolean;
  created_at: string;
}

const Staff = () => {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ 
    staff_id: '', 
    full_name: '', 
    email: '', 
    phone: '',
    position: '', 
    department: '',
    date_of_joining: new Date().toISOString().split('T')[0]
  });
  const [creating, setCreating] = useState(false);
  const { toast } = useToast();

  const fetchStaff = async () => {
    setLoading(true);
    const { data } = await (supabase.from('staff').select('*') as any).order('created_at', { ascending: false });
    setStaff((data as StaffMember[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchStaff(); }, []);

  const handleAdd = async () => {
    if (!form.staff_id || !form.full_name || !form.position) {
      toast({ title: 'Error', description: 'Staff ID, Name, and Position are required', variant: 'destructive' });
      return;
    }
    setCreating(true);
    const { error } = await (supabase.from('staff').insert({
      staff_id: form.staff_id,
      full_name: form.full_name,
      email: form.email || null,
      phone: form.phone || null,
      position: form.position,
      department: form.department || null,
      date_of_joining: form.date_of_joining || null,
      is_active: true,
    } as any) as any);
    
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: `Staff member "${form.full_name}" added!` });
      setForm({ 
        staff_id: '', 
        full_name: '', 
        email: '', 
        phone: '',
        position: '', 
        department: '',
        date_of_joining: new Date().toISOString().split('T')[0]
      });
      setDialogOpen(false);
      fetchStaff();
    }
    setCreating(false);
  };

  const handleDelete = async (id: string) => {
    await supabase.from('staff').delete().eq('id', id);
    fetchStaff();
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Staff Management</h1>
          <p className="text-muted-foreground text-sm mt-1">Add and manage library staff</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><UserPlus className="w-4 h-4 sm:mr-2" /><span className="hidden sm:inline">Add Staff</span></Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="font-display">Add New Staff Member</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4">
              <div><Label>Staff ID</Label><Input value={form.staff_id} onChange={e => setForm({ ...form, staff_id: e.target.value })} placeholder="STF001" /></div>
              <div><Label>Full Name</Label><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="John Doe" /></div>
              <div><Label>Position</Label><Input value={form.position} onChange={e => setForm({ ...form, position: e.target.value })} placeholder="Librarian" /></div>
              <div><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="staff@school.com" /></div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+1234567890" /></div>
              <div><Label>Department</Label><Input value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} placeholder="Library" /></div>
              <div><Label>Date of Joining</Label><Input type="date" value={form.date_of_joining} onChange={e => setForm({ ...form, date_of_joining: e.target.value })} /></div>
              <Button onClick={handleAdd} className="w-full" disabled={creating}>
                {creating ? 'Creating...' : 'Add Staff Member'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="space-y-2">{[1, 2].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded" />)}</div>
      ) : staff.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <UserPlus className="w-12 h-12 text-primary/30 mb-4" />
            <p className="text-muted-foreground">No staff members added yet.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Mobile card view */}
          <div className="block sm:hidden space-y-3">
            {staff.map(s => (
              <Card key={s.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground">{s.full_name}</p>
                      <p className="text-xs text-muted-foreground">{s.position}</p>
                      <p className="text-xs text-muted-foreground">ID: {s.staff_id}</p>
                      {s.email && <p className="text-xs text-muted-foreground truncate">{s.email}</p>}
                      {s.department && <p className="text-xs text-muted-foreground">{s.department}</p>}
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleDelete(s.id)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop table view */}
          <Card className="hidden sm:block">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Staff ID</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Name</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Position</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Department</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Email</th>
                    <th className="w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map(s => (
                    <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="p-3 text-sm text-foreground">{s.staff_id}</td>
                      <td className="p-3 text-sm text-foreground">{s.full_name}</td>
                      <td className="p-3 text-sm text-foreground">{s.position}</td>
                      <td className="p-3 text-sm text-muted-foreground">{s.department || '—'}</td>
                      <td className="p-3 text-sm text-muted-foreground">{s.email || '—'}</td>
                      <td className="p-3 text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(s.id)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};

export default Staff;
