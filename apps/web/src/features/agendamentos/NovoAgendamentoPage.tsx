import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mensagemDeErro } from '../../shared/api/http';
import { formatarMoeda, hojeISO } from '../../shared/lib/format';
import { Alert, Button, Card, EmptyState, Loading, PageHeader, SelectField, TextField } from '../../shared/ui';
import { useBarbeiros } from '../barbeiros/api';
import { useServicos } from '../servicos/api';
import { useAgendar, useHorariosDisponiveis } from './api';

/** Fluxo do diagrama de atividades: serviço → barbeiro → horário → confirmação. */
export function NovoAgendamentoPage() {
  const navigate = useNavigate();
  const servicos = useServicos();
  const barbeiros = useBarbeiros();
  const agendar = useAgendar();

  const [servicoId, setServicoId] = useState<number | null>(null);
  const [barbeiroId, setBarbeiroId] = useState<number | null>(null);
  const [data, setData] = useState(hojeISO());
  const [hora, setHora] = useState<string | null>(null);

  const horarios = useHorariosDisponiveis(barbeiroId, servicoId, data);
  const servico = servicos.data?.find((s) => s.id === servicoId);

  // Trocar serviço/barbeiro/data invalida o horário escolhido.
  useEffect(() => setHora(null), [servicoId, barbeiroId, data]);

  if (servicos.isLoading || barbeiros.isLoading) return <Loading />;

  function confirmar() {
    if (!servicoId || !barbeiroId || !hora) return;
    agendar.mutate(
      { servicoId, barbeiroId, data, hora },
      { onSuccess: () => navigate('/meus-agendamentos', { state: { sucesso: 'Agendamento confirmado!' } }) },
    );
  }

  return (
    <>
      <PageHeader title="Agendar horário" subtitle="Escolha o serviço, o barbeiro e um horário disponível." />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card title="1. Serviço, barbeiro e data">
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField label="Serviço" value={servicoId ?? ''} onChange={(e) => setServicoId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">Selecione…</option>
              {servicos.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome} — {formatarMoeda(s.precoCentavos)}
                </option>
              ))}
            </SelectField>
            <SelectField label="Barbeiro" value={barbeiroId ?? ''} onChange={(e) => setBarbeiroId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">Selecione…</option>
              {barbeiros.data?.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nome} ({b.especialidade})
                </option>
              ))}
            </SelectField>
            <TextField label="Data" type="date" min={hojeISO()} value={data} onChange={(e) => setData(e.target.value)} />
          </div>

          <h3 className="mb-2 mt-6 text-sm font-semibold text-zinc-700">2. Horários disponíveis</h3>
          {!servicoId || !barbeiroId ? (
            <EmptyState>Selecione o serviço e o barbeiro para ver os horários.</EmptyState>
          ) : horarios.isLoading ? (
            <Loading />
          ) : horarios.isError ? (
            <Alert>{mensagemDeErro(horarios.error)}</Alert>
          ) : horarios.data?.length === 0 ? (
            <EmptyState>Não há horários livres neste dia. Tente outra data ou outro barbeiro.</EmptyState>
          ) : (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Horários disponíveis">
              {horarios.data?.map((h) => (
                <button
                  key={h}
                  type="button"
                  role="radio"
                  aria-checked={hora === h}
                  onClick={() => setHora(h)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition ${
                    hora === h ? 'bg-amber-500 text-white ring-amber-500' : 'bg-white ring-zinc-300 hover:bg-amber-50'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card title="3. Confirmação">
          {agendar.isError && <div className="mb-3"><Alert>{mensagemDeErro(agendar.error)}</Alert></div>}
          {servico && barbeiroId && hora ? (
            <dl className="space-y-2 text-sm">
              <div><dt className="text-zinc-500">Serviço</dt><dd className="font-medium">{servico.nome} ({servico.duracaoMinutos} min)</dd></div>
              <div><dt className="text-zinc-500">Barbeiro</dt><dd className="font-medium">{barbeiros.data?.find((b) => b.id === barbeiroId)?.nome}</dd></div>
              <div><dt className="text-zinc-500">Quando</dt><dd className="font-medium">{data.split('-').reverse().join('/')} às {hora}</dd></div>
              <div><dt className="text-zinc-500">Valor</dt><dd className="text-lg font-bold">{formatarMoeda(servico.precoCentavos)}</dd></div>
            </dl>
          ) : (
            <p className="text-sm text-zinc-500">Escolha um horário para revisar o resumo.</p>
          )}
          <Button className="mt-5 w-full" disabled={!hora} loading={agendar.isPending} onClick={confirmar}>
            Confirmar agendamento
          </Button>
        </Card>
      </div>
    </>
  );
}
