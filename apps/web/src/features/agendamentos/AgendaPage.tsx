import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { mensagemDeErro } from '../../shared/api/http';
import type { Agendamento, StatusAgendamento } from '../../shared/api/types';
import { formatarData, formatarMoeda, hojeISO } from '../../shared/lib/format';
import { Alert, Badge, Button, Card, EmptyState, Loading, PageHeader, SelectField, Table, Td, TextField } from '../../shared/ui';
import { useUsuario } from '../auth/AuthContext';
import { useAgendamentos, useCancelarAgendamento, useConcluirAgendamento } from './api';

const STATUS: Record<StatusAgendamento, { rotulo: string; tone: 'neutral' | 'green' | 'amber' | 'red' | 'blue' }> = {
  PENDENTE: { rotulo: 'Pendente', tone: 'amber' },
  CONFIRMADO: { rotulo: 'Confirmado', tone: 'blue' },
  CONCLUIDO: { rotulo: 'Concluído', tone: 'green' },
  CANCELADO: { rotulo: 'Cancelado', tone: 'red' },
};

/**
 * Uma única tela com comportamento por perfil:
 * cliente = histórico e cancelamento; barbeiro = agenda do dia e conclusão de atendimentos; admin = visão geral.
 */
export function AgendaPage() {
  const usuario = useUsuario();
  const location = useLocation();
  const sucessoInicial = (location.state as { sucesso?: string } | null)?.sucesso;

  const ehCliente = usuario.perfil === 'CLIENTE';
  const [data, setData] = useState(ehCliente ? '' : hojeISO());
  const [status, setStatus] = useState('');
  const [sucesso, setSucesso] = useState<string | null>(sucessoInicial ?? null);

  const { data: lista, isLoading, error } = useAgendamentos({ data: data || undefined, status: status || undefined });
  const cancelar = useCancelarAgendamento();
  const concluir = useConcluirAgendamento();

  const titulo = ehCliente ? 'Meus agendamentos' : usuario.perfil === 'BARBEIRO' ? 'Minha agenda' : 'Agenda geral';
  const erroAcao = cancelar.error ?? concluir.error;

  function aoCancelar(a: Agendamento) {
    if (!window.confirm(`Cancelar o agendamento de ${formatarData(a.data)} às ${a.inicio}?`)) return;
    setSucesso(null);
    cancelar.mutate(a.id, { onSuccess: () => setSucesso('Agendamento cancelado.') });
  }

  function aoConcluir(a: Agendamento) {
    setSucesso(null);
    concluir.mutate(a.id, { onSuccess: () => setSucesso('Atendimento concluído.') });
  }

  return (
    <>
      <PageHeader title={titulo} />
      <div className="space-y-4">
        {sucesso && <Alert tone="success">{sucesso}</Alert>}
        {erroAcao && <Alert>{mensagemDeErro(erroAcao)}</Alert>}

        <Card>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Data" type="date" value={data} onChange={(e) => setData(e.target.value)} hint={data ? undefined : 'Todas as datas'} />
            <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Todos</option>
              {Object.entries(STATUS).map(([valor, { rotulo }]) => (
                <option key={valor} value={valor}>{rotulo}</option>
              ))}
            </SelectField>
            <div className="flex items-end">
              <Button variant="secondary" onClick={() => { setData(''); setStatus(''); }}>Limpar filtros</Button>
            </div>
          </div>
        </Card>

        <Card>
          {isLoading ? (
            <Loading />
          ) : error ? (
            <Alert>{mensagemDeErro(error)}</Alert>
          ) : !lista?.length ? (
            <EmptyState>Nenhum agendamento encontrado.</EmptyState>
          ) : (
            <Table headers={['Data', 'Horário', 'Serviço', ehCliente ? 'Barbeiro' : 'Cliente', ...(usuario.perfil === 'ADMINISTRADOR' ? ['Barbeiro'] : []), 'Valor', 'Status', '']}>
              {lista.map((a) => (
                <tr key={a.id}>
                  <Td>{formatarData(a.data)}</Td>
                  <Td>{a.inicio}–{a.fim}</Td>
                  <Td>{a.servico.nome}</Td>
                  <Td>{ehCliente ? a.barbeiro.nome : a.cliente.nome}</Td>
                  {usuario.perfil === 'ADMINISTRADOR' && <Td>{a.barbeiro.nome}</Td>}
                  <Td>{formatarMoeda(a.precoCentavos)}</Td>
                  <Td><Badge tone={STATUS[a.status].tone}>{STATUS[a.status].rotulo}</Badge></Td>
                  <Td className="space-x-2 whitespace-nowrap text-right">
                    {a.status === 'CONFIRMADO' && usuario.perfil !== 'CLIENTE' && (
                      <Button loading={concluir.isPending && concluir.variables === a.id} onClick={() => aoConcluir(a)}>Concluir atendimento</Button>
                    )}
                    {a.status === 'CONFIRMADO' && usuario.perfil !== 'BARBEIRO' && (
                      <Button variant="danger" loading={cancelar.isPending && cancelar.variables === a.id} onClick={() => aoCancelar(a)}>Cancelar</Button>
                    )}
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
