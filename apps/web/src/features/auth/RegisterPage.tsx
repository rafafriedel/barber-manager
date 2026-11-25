import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { mensagemDeErro } from '../../shared/api/http';
import { Alert, Button, Card, TextField } from '../../shared/ui';
import { useAuth } from './AuthContext';
import { AuthShell } from './AuthShell';

export function RegisterPage() {
  const { usuario, registrar } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nome: '', email: '', telefone: '', senha: '' });
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  const campo = (nome: keyof typeof form) => ({
    value: form[nome],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [nome]: e.target.value })),
  });

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await registrar(form);
      navigate('/', { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell>
      <Card title="Criar conta de cliente">
        <form onSubmit={aoEnviar} className="space-y-4">
          {erro && <Alert>{erro}</Alert>}
          <TextField label="Nome completo" autoComplete="name" required minLength={2} {...campo('nome')} />
          <TextField label="E-mail" type="email" autoComplete="email" required {...campo('email')} />
          <TextField label="Telefone" type="tel" autoComplete="tel" required minLength={8} {...campo('telefone')} />
          <TextField label="Senha" type="password" autoComplete="new-password" required minLength={8} hint="Mínimo de 8 caracteres." {...campo('senha')} />
          <Button type="submit" loading={enviando} className="w-full">
            Criar conta
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-zinc-600">
          Já tem conta?{' '}
          <Link to="/login" className="font-medium text-amber-700 hover:underline">
            Entrar
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
