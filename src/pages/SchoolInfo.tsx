import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Trash2, School, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface Department { id: string; name: string; description: string | null; }
interface Level { id: string; name: string; department_id: string; }
interface ClassItem { id: string; name: string; level_id: string; }

const SchoolInfo = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deptDialog, setDeptDialog] = useState(false);
  const [levelDialog, setLevelDialog] = useState<string | null>(null);
  const [classDialog, setClassDialog] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const { toast } = useToast();

  const fetchAll = async () => {
    setLoading(true);
    const [dRes, lRes, cRes] = await Promise.all([
      supabase.from('departments').select('*').order('name'),
      supabase.from('levels').select('*').order('name'),
      supabase.from('classes').select('*').order('name'),
    ]);
    setDepartments((dRes.data as Department[]) || []);
    setLevels((lRes.data as Level[]) || []);
    setClasses((cRes.data as ClassItem[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const addDepartment = async () => {
    if (!newName) return;
    const { error } = await supabase.from('departments').insert({ name: newName, description: newDesc || null });
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Success', description: 'Department added!' });
    setNewName(''); setNewDesc(''); setDeptDialog(false); fetchAll();
  };

  const addLevel = async (deptId: string) => {
    if (!newName) return;
    const { error } = await supabase.from('levels').insert({ name: newName, department_id: deptId });
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Success', description: 'Level added!' });
    setNewName(''); setLevelDialog(null); fetchAll();
  };

  const addClass = async (levelId: string) => {
    if (!newName) return;
    const { error } = await supabase.from('classes').insert({ name: newName, level_id: levelId });
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Success', description: 'Class added!' });
    setNewName(''); setClassDialog(null); fetchAll();
  };

  const deleteDept = async (id: string) => { 
    const { error } = await supabase.from('departments').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Success', description: 'Department deleted!' });
    fetchAll();
  };
  
  const deleteLevel = async (id: string) => { 
    const { error } = await supabase.from('levels').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Success', description: 'Level deleted!' });
    fetchAll();
  };
  
  const deleteClass = async (id: string) => { 
    const { error } = await supabase.from('classes').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: 'Success', description: 'Class deleted!' });
    fetchAll();
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">School Info</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage departments, levels, and classes</p>
        </div>
        <Dialog open={deptDialog} onOpenChange={setDeptDialog}>
          <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 sm:mr-2" /><span className="hidden sm:inline">Add Department</span></Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle className="font-display">Add Department</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4">
              <div><Label>Name</Label><Input value={newName} onChange={e => setNewName(e.target.value)} /></div>
              <div><Label>Description</Label><Input value={newDesc} onChange={e => setNewDesc(e.target.value)} /></div>
              <Button onClick={addDepartment} className="w-full">Add Department</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="space-y-4">{[1, 2].map(i => <div key={i} className="h-24 bg-muted animate-pulse rounded-xl" />)}</div>
      ) : departments.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16">
          <School className="w-12 h-12 text-primary/30 mb-4" />
          <p className="text-muted-foreground text-sm">No departments yet. Add your first department!</p>
        </CardContent></Card>
      ) : (
        <Accordion type="multiple" className="space-y-3">
          {departments.map(dept => (
            <AccordionItem key={dept.id} value={dept.id} className="border rounded-xl overflow-hidden bg-card">
              <AccordionTrigger className="px-4 sm:px-6 py-4 hover:no-underline">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <School className="w-5 h-5 text-primary shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="font-display font-semibold text-foreground text-sm sm:text-base truncate">{dept.name}</p>
                    {dept.description && <p className="text-xs text-muted-foreground truncate">{dept.description}</p>}
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 sm:px-6 pb-4">
                <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                  <span className="text-sm font-medium text-muted-foreground">Levels</span>
                  <div className="flex gap-2">
                    <Dialog open={levelDialog === dept.id} onOpenChange={o => { setLevelDialog(o ? dept.id : null); setNewName(''); }}>
                      <DialogTrigger asChild><Button variant="outline" size="sm"><Plus className="w-3 h-3 mr-1" /> Level</Button></DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Add Level to {dept.name}</DialogTitle></DialogHeader>
                        <div className="space-y-4 mt-4">
                          <div><Label>Level Name</Label><Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Senior One" /></div>
                          <Button onClick={() => addLevel(dept.id)} className="w-full">Add Level</Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteDept(dept.id)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>

                {levels.filter(l => l.department_id === dept.id).map(level => (
                  <div key={level.id} className="ml-2 sm:ml-4 mb-3 p-3 rounded-lg border border-border">
                    <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="font-medium text-sm text-foreground truncate">{level.name}</span>
                      </div>
                      <div className="flex gap-1">
                        <Dialog open={classDialog === level.id} onOpenChange={o => { setClassDialog(o ? level.id : null); setNewName(''); }}>
                          <DialogTrigger asChild><Button variant="outline" size="sm"><Plus className="w-3 h-3 mr-1" /> Class</Button></DialogTrigger>
                          <DialogContent>
                            <DialogHeader><DialogTitle>Add Class to {level.name}</DialogTitle></DialogHeader>
                            <div className="space-y-4 mt-4">
                              <div><Label>Class Name</Label><Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Class A" /></div>
                              <Button onClick={() => addClass(level.id)} className="w-full">Add Class</Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteLevel(level.id)}>
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <div className="ml-4 sm:ml-6 flex flex-wrap gap-2">
                      {classes.filter(c => c.level_id === level.id).map(cls => (
                        <div key={cls.id} className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-accent text-xs sm:text-sm text-accent-foreground">
                          {cls.name}
                          <button onClick={() => deleteClass(cls.id)} className="ml-1 text-destructive hover:text-destructive/80">×</button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  );
};

export default SchoolInfo;
