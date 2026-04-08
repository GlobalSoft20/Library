import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Search, BookOpen, Trash2, Upload, Image } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

interface Book {
  id: string; title: string; author: string; category: string;
  total_copies: number; available_copies: number; cover_url: string | null; created_at: string;
}

const Books = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ title: '', author: '', category: '', total_copies: 1 });
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const fetchBooks = async () => {
    setLoading(true);
    const { data } = await supabase.from('books').select('*').order('created_at', { ascending: false });
    setBooks((data as Book[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchBooks(); }, []);

  const handleCoverSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleAdd = async () => {
    if (!form.title || !form.author) {
      toast({ title: 'Error', description: 'Title and Author are required', variant: 'destructive' });
      return;
    }
    setUploading(true);
    let cover_url: string | null = null;

    if (coverFile) {
      const ext = coverFile.name.split('.').pop();
      const path = `covers/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('book-covers').upload(path, coverFile);
      if (uploadError) {
        toast({ title: 'Upload Error', description: uploadError.message, variant: 'destructive' });
        setUploading(false);
        return;
      }
      const { data: urlData } = supabase.storage.from('book-covers').getPublicUrl(path);
      cover_url = urlData.publicUrl;
    }

    const { error } = await supabase.from('books').insert({
      title: form.title, author: form.author,
      category: form.category || null, total_copies: form.total_copies,
      available_copies: form.total_copies, cover_url,
    });
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Book added successfully!' });
      setForm({ title: '', author: '', category: '', total_copies: 1 });
      setCoverFile(null); setCoverPreview(null);
      setDialogOpen(false);
      fetchBooks();
    }
    setUploading(false);
  };

  const handleDelete = async (id: string) => {
    try {
      // First check if the book has any active borrowing records
      const { data: borrowingRecords } = await supabase
        .from('borrowing_records')
        .select('id')
        .eq('book_id', id)
        .eq('status', 'active');

      if (borrowingRecords && borrowingRecords.length > 0) {
        toast({
          title: 'Cannot Delete Book',
          description: 'This book has active borrowing records and cannot be deleted.',
          variant: 'destructive'
        });
        return;
      }

      const { error } = await supabase.from('books').delete().eq('id', id);

      if (error) {
        toast({
          title: 'Error',
          description: `Failed to delete book: ${error.message}`,
          variant: 'destructive'
        });
      } else {
        toast({
          title: 'Success',
          description: 'Book deleted successfully!'
        });
        fetchBooks();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred while deleting the book.',
        variant: 'destructive'
      });
    }
  };

  const filtered = books.filter(b =>
    b.title.toLowerCase().includes(search.toLowerCase()) ||
    b.author.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Books</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your library collection</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="w-4 h-4 sm:mr-2" /><span className="hidden sm:inline">Add Book</span></Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="font-display">Add New Book</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4">
              <div><Label>Book Name</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Enter book name" /></div>
              <div><Label>Author</Label><Input value={form.author} onChange={e => setForm({ ...form, author: e.target.value })} placeholder="Enter author name" /></div>
              <div><Label>Category</Label><Input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="e.g. Fiction, Science" /></div>
              <div><Label>Total Books in Library</Label><Input type="number" min={1} value={form.total_copies} onChange={e => setForm({ ...form, total_copies: Math.max(1, parseInt(e.target.value) || 1) })} /></div>
              <div>
                <Label>Cover Page</Label>
                <div className="mt-2">
                  {coverPreview ? (
                    <div className="relative w-32 h-44 rounded-lg overflow-hidden border border-border mb-2">
                      <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
                      <button onClick={() => { setCoverFile(null); setCoverPreview(null); }} className="absolute top-1 right-1 p-1 rounded bg-destructive text-destructive-foreground text-xs">✕</button>
                    </div>
                  ) : null}
                  <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleCoverSelect} />
                  <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                    <Image className="w-4 h-4 mr-2" /> Upload Cover
                  </Button>
                </div>
              </div>
              <Button onClick={handleAdd} className="w-full" disabled={uploading}>{uploading ? 'Adding...' : 'Add Book'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative w-full sm:max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input className="pl-10" placeholder="Search books by name..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <div key={i} className="h-40 bg-muted animate-pulse rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <BookOpen className="w-12 h-12 text-primary/30 mb-4" />
            <p className="text-muted-foreground">No books found. Add your first book!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(book => (
            <Card key={book.id} className="hover:shadow-md transition-shadow overflow-hidden">
              {book.cover_url && (
                <div className="h-40 sm:h-48 overflow-hidden">
                  <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover" />
                </div>
              )}
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="font-display text-base sm:text-lg leading-tight">{book.title}</CardTitle>
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => handleDelete(book.id)}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="text-muted-foreground">by {book.author}</p>
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className="text-muted-foreground">{book.category || '—'}</span>
                  <span className="font-medium text-primary">{book.available_copies}/{book.total_copies}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Books;
