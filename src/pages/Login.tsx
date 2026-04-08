import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from '@/hooks/useTheme';
import { Library, LogIn, Sun, Moon, BookOpen, Users, Target, Lightbulb } from 'lucide-react';
import heroImage from '@/assets/hero-students.jpg';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      toast({ title: 'Login Failed', description: error.message, variant: 'destructive' });
    } else {
      navigate('/dashboard');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - School Info */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${heroImage})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/70 to-primary/90" />
        <div className="relative z-10 flex flex-col justify-center p-12 max-w-lg mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-xl bg-primary-foreground/20 backdrop-blur-sm flex items-center justify-center">
              <Library className="w-7 h-7 text-primary-foreground" />
            </div>
            <h1 className="font-display text-2xl font-bold text-primary-foreground">Gs KINTOBO</h1>
          </div>

          <h2 className="font-display text-4xl font-extrabold text-primary-foreground mb-4 leading-tight">
            Empowering Minds, Building Futures
          </h2>
          <p className="text-primary-foreground/80 text-lg mb-10 leading-relaxed">
            A modern library management system designed to nurture curiosity, foster collaboration, and support academic excellence.
          </p>

          <div className="space-y-4">
            {[
              { icon: BookOpen, title: 'Knowledge', desc: 'Foster continuous learning and intellectual curiosity' },
              { icon: Users, title: 'Collaboration', desc: 'Work together to achieve shared educational goals' },
              { icon: Target, title: 'Excellence', desc: 'Strive for the highest standards in academics' },
              { icon: Lightbulb, title: 'Innovation', desc: 'Embrace new ideas and creative solutions' },
            ].map(v => (
              <div key={v.title} className="flex items-start gap-3 p-3 rounded-lg bg-primary-foreground/10 backdrop-blur-sm">
                <v.icon className="w-5 h-5 text-primary-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-primary-foreground">{v.title}</p>
                  <p className="text-xs text-primary-foreground/70">{v.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-4 bg-background relative">
        <button
          onClick={toggleTheme}
          className="absolute top-4 right-4 p-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-accent transition-colors"
        >
          {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
        </button>

        <Card className="w-full max-w-md shadow-xl border-border">
          <CardHeader className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-primary flex items-center justify-center">
              <Library className="w-8 h-8 text-primary-foreground" />
            </div>
            <div>
              <CardTitle className="font-display text-2xl">Welcome Back</CardTitle>
              <p className="text-muted-foreground text-sm mt-1">Sign in to Gs KINTOBO</p>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="librarian@school.com" required />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                <LogIn className="w-4 h-4 mr-2" />
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground mt-6">
              Don't have an account?{' '}
              <Link to="/register" className="text-primary font-medium hover:underline">Register</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;
