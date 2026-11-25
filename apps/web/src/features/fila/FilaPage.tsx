import { useState, type FormEvent } from 'react';
import { mensagemDeErro } from '../../shared/api/http';
import type { EntradaFila } from '../../shared/api/types';
import { formatarEspera } from '../../shared/lib/format';
import { Alert, Badge, Button, Card, EmptyState, Loading, PageHeader, SelectField, TextField } from '../../shared/ui';
import { useUsuario } from '../auth/AuthContext';
import { useBarbeiros } from '../barbeiros/api';
import { useServicos } from '../servicos/api';
import {
  useChamarProximo,
  useConcluirDaFila,
  useDesistirDaFila,
  useEntrarNaFila,
  useFila,
  useMinhaPosicao,
} from './api';

export function FilaPage() {
  const { perfil } = useUsuario();
  return perfil === 'CLIENTE' ? <FilaDoCliente /> : <GestaoDaFila />;
}

function FilaDoCliente() {
  const posicao = useMinhaPosicao();
  const servicos = useServicos();
  const entrar = useEntrarNaFila();
  const desistir = useDesistirDaFila();
  const [servicoId, setServicoId] = useState('');

  const entrada = posicao.data;

  async function aoEntrar(e: FormEvent) {
    e.preventDefault();
    await entrar.mutateAsync({ servicoId: Number(servicoId) }).catch(() => {});
  }

  return (
    <>
      <PageHeader title="Fila de espera" subtitle="Sem horário marcado? Entre na fila e acompanhe sua posição." />
      <div className="mx-auto max-w-lg space-y-4">
        {posicao.isLoading ? (
          <Loading />
        ) : entrada ? (
          <Card title="Você está na fila">
            <div className="text-center">
              {entrada.status === 'EM_ATENDIMENTO' ? (
                <>
                  <Badge tone="green">Chamado!</Badge>
                  <p className="mt-3 text-lg font-semibold">Dirija-se ao barbeiro {entrada.barbeiro?.nome}.</p>
                </>
              ) : (
                <>
                  <p className="text-6xl font-bold text-amber-600">{entrada.posicao}º</p>
                  <p className="mt-2 text-sm text-zinc-600">Espera estimada: <strong>{formatarEspera(entrada.esperaEstimadaMin)}</strong></p>
                </>
              )}
              <p className="mt-3 text-sm text-zinc-500">Serviço: {entrada.servico.nome}</p>
              <p className="text-xs text-zinc-400">Esta tela atualiza automaticamente.</p>
            </div>
            {desistir.isError && <div className="mt-3"><Alert>{mensagemDeErro(desistir.error)}</Alert></div>}
            {entrada.status === 'AGUARDANDO' && (
              <Button
                variant="secondary"
                className="mt-4 w-full"
                loading={desistir.isPending}
                onClick={() => window.confirm('Sair da fila de espera?') && desistir.mutate(entrada.id)}
              >
                Sair da fila
              </Button>
            )}
          </Card>
        ) : (
          <Card title="Entrar na fila">
            <form onSubmit={aoEntrar} className="space-y-4">
              {entrar.isError && <Alert>{mensagemDeErro(entrar.error)}</Alert>}
              <SelectField label="Serviço desejado" required value={servicoId} onChange={(e) => setServicoId(e.target.value)}>
                <option value="">Selecione…</option>
                {servicos.data?.map((s) => <option key={s.id} value={s.id}>{s.nome} ({s.duracaoMinutos} min)</option>)}
              </SelectField>
              <Button type="submit" className="w-full" loading={entrar.isPending}>Entrar na fila</Button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}

function GestaoDaFila() {
  const usuario = useUsuario();
  const ehAdmin = usuario.perfil === 'ADMINISTRADOR';
  const fila = useFila();
  const barbeiros = useBarbeiros();
  const chamar = useChamarProximo();
  const concluir = useConcluirDaFila();
  const desistir = useDesistirDaFila();

  const [barbeiroId, setBarbeiroId] = useState('');

  const aguardando = fila.data?.filter((e) => e.status === 'AGUARDANDO') ?? [];
  const emAtendimento = fila.data?.filter((e) => e.status === 'EM_ATENDIMENTO') ?? [];
  const erro = chamar.error ?? concluir.error ?? desistir.error;

  const linha = (e: EntradaFila) => (
    <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
      <div>
        <p className="font-medium">
          {e.posicao !== null && <span className="mr-2 text-amber-600">{e.posicao}º</span>}
          {e.nomeCliente}
        </p>
        <p className="text-xs text-zinc-500">
          {e.servico.nome}
          {e.barbeiro ? ` · com ${e.barbeiro.nome}` : ` · espera ${formatarEspera(e.esperaEstimadaMin)}`}
        </p>
      </div>
      <div className="flex gap-2">
        {e.status === 'EM_ATENDIMENTO' && (
          <Button loading={concluir.isPending && concluir.variables === e.id} onClick={() => concluir.mutate(e.id)}>Finalizar</Button>
        )}
        {ehAdmin && (
          <Button variant="ghost" onClick={() => window.confirm(`Remover ${e.nomeCliente} da fila?`) && desistir.mutate(e.id)}>Remover</Button>
        )}
      </div>
    </li>
  );

  return (
    <>
      <PageHeader title="Fila de espera" subtitle="Atualiza automaticamente a cada 10 segundos." />
      <div className="space-y-4">
        {erro && <Alert>{mensagemDeErro(erro)}</Alert>}

        <Card
          title="Chamar próximo"
          actions={
            <div className="flex items-end gap-2">
              {ehAdmin && (
                <SelectField label="" aria-label="Barbeiro" value={barbeiroId} onChange={(e) => setBarbeiroId(e.target.value)}>
                  <option value="">Barbeiro…</option>
                  {barbeiros.data?.filter((b) => b.ativo).map((b) => <option key={b.id} value={b.id}>{b.nome}</option>)}
                </SelectField>
              )}
              <Button
                loading={chamar.isPending}
                disabled={ehAdmin && !barbeiroId}
                onClick={() => chamar.mutate(ehAdmin ? Number(barbeiroId) : undefined)}
              >
                Chamar próximo
              </Button>
            </div>
          }
        >
          <p className="text-sm text-zinc-600">{aguardando.length} cliente(s) aguardando · {emAtendimento.length} em atendimento.</p>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Aguardando">
            {fila.isLoading ? <Loading /> : aguardando.length ? <ul className="divide-y divide-zinc-100">{aguardando.map(linha)}</ul> : <EmptyState>Fila vazia.</EmptyState>}
          </Card>
          <Card title="Em atendimento">
            {emAtendimento.length ? <ul className="divide-y divide-zinc-100">{emAtendimento.map(linha)}</ul> : <EmptyState>Ninguém em atendimento.</EmptyState>}
          </Card>
        </div>

      </div>
    </>
  );
}
