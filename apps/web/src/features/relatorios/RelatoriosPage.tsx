import { useState } from 'react';
import { mensagemDeErro } from '../../shared/api/http';
import { hojeISO, inicioDoMesISO } from '../../shared/lib/format';
import { Alert, Card, EmptyState, Loading, PageHeader, Table, Td, TextField } from '../../shared/ui';
import { useRelatorioGerencial } from './api';

function Indicador({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-zinc-200">
      <p className="text-xs uppercase text-zinc-500">{rotulo}</p>
      <p className="mt-1 text-2xl font-bold">{valor}</p>
    </div>
  );
}

const horas = (minutos: number) => `${(minutos / 60).toFixed(1).replace('.', ',')} h`;

export function RelatoriosPage() {
  const [de, setDe] = useState(inicioDoMesISO());
  const [ate, setAte] = useState(hojeISO());
  const relatorio = useRelatorioGerencial(de, ate);
  const dados = relatorio.data;

  return (
    <>
      <PageHeader
        title="Relatórios gerenciais"
        subtitle="Atendimentos realizados, cancelamentos e ocupação por barbeiro."
      />
      <div className="space-y-4">
        <Card>
          <div className="grid max-w-md gap-4 sm:grid-cols-2">
            <TextField label="De" type="date" value={de} max={ate} onChange={(e) => setDe(e.target.value)} />
            <TextField label="Até" type="date" value={ate} min={de} onChange={(e) => setAte(e.target.value)} />
          </div>
        </Card>

        {relatorio.isLoading ? (
          <Loading />
        ) : relatorio.isError ? (
          <Alert>{mensagemDeErro(relatorio.error)}</Alert>
        ) : (
          dados && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Indicador rotulo="Agendamentos no período" valor={dados.totais.agendamentos} />
                <Indicador rotulo="Atendimentos realizados" valor={dados.totais.atendimentosRealizados} />
                <Indicador rotulo="Cancelamentos" valor={dados.totais.cancelamentos} />
              </div>

              <Card title="Ocupação por barbeiro">
                {dados.porBarbeiro.length === 0 ? (
                  <EmptyState>Nenhum barbeiro cadastrado.</EmptyState>
                ) : (
                  <Table headers={['Barbeiro', 'Atendimentos', 'Cancelamentos', 'Horas agendadas', 'Horas de expediente', 'Ocupação']}>
                    {dados.porBarbeiro.map((b) => (
                      <tr key={b.barbeiroId}>
                        <Td className="font-medium">{b.nome}</Td>
                        <Td>{b.atendimentosRealizados}</Td>
                        <Td>{b.cancelamentos}</Td>
                        <Td>{horas(b.minutosAgendados)}</Td>
                        <Td>{horas(b.minutosDisponiveis)}</Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-zinc-200" aria-hidden>
                              <div className="h-full bg-amber-500" style={{ width: `${b.ocupacaoPercentual}%` }} />
                            </div>
                            <span>{b.ocupacaoPercentual}%</span>
                          </div>
                        </Td>
                      </tr>
                    ))}
                  </Table>
                )}
              </Card>
            </>
          )
        )}
      </div>
    </>
  );
}
