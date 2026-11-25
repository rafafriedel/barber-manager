import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { mensagemDeErro } from '../../shared/api/http';
import { Alert, Button, Card, TextField } from '../../shared/ui';
import { useAuth } from './AuthContext';
import { AuthShell } from './AuthShell';

export function LoginPage() {
  const { usuario, entrar } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email, senha);
      navigate('/', { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell>
      <Card title="Entrar">
        <form onSubmit={aoEnviar} className="space-y-4">
          {erro && <Alert>{erro}</Alert>}
          <TextField label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField label="Senha" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
          <Button type="submit" loading={enviando} className="w-full">
            Entrar
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-zinc-600">
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className="font-medium text-amber-700 hover:underline">
            Cadastre-se
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
