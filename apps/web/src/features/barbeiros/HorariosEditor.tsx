import { useState } from 'react';
import { mensagemDeErro } from '../../shared/api/http';
import type { Barbeiro, HorarioTrabalho } from '../../shared/api/types';
import { DIAS_SEMANA } from '../../shared/lib/format';
import { Alert, Button } from '../../shared/ui';
import { useDefinirHorarios } from './api';

/** Editor da grade semanal ("Registrar Horário de Trabalho"). Reinicie o estado trocando a `key` ao mudar de barbeiro. */
export function HorariosEditor({ barbeiro, onSalvo }: { barbeiro: Barbeiro; onSalvo?: () => void }) {
  const [horarios, setHorarios] = useState<HorarioTrabalho[]>(barbeiro.horarios);
  const [salvo, setSalvo] = useState(false);
  const definir = useDefinirHorarios();

  const alterar = (indice: number, parcial: Partial<HorarioTrabalho>) => {
    setSalvo(false);
    setHorarios((atual) => atual.map((h, i) => (i === indice ? { ...h, ...parcial } : h)));
  };

  const adicionar = (diaSemana: number) => {
    setSalvo(false);
    setHorarios((atual) => [...atual, { diaSemana, inicio: '09:00', fim: '18:00' }]);
  };

  const remover = (indice: number) => {
    setSalvo(false);
    setHorarios((atual) => atual.filter((_, i) => i !== indice));
  };

  async function salvar() {
    await definir
      .mutateAsync({ id: barbeiro.id, horarios })
      .then(() => {
        setSalvo(true);
        onSalvo?.();
      })
      .catch(() => {});
  }

  return (
    <div className="space-y-3">
      {definir.isError && <Alert>{mensagemDeErro(definir.error)}</Alert>}
      {salvo && <Alert tone="success">Horários salvos.</Alert>}

      {DIAS_SEMANA.map((nome, dia) => {
        const doDia = horarios.map((h, indice) => ({ h, indice })).filter(({ h }) => h.diaSemana === dia);
        return (
          <div key={dia} className="flex flex-wrap items-center gap-3 border-b border-zinc-100 pb-3">
            <span className="w-24 text-sm font-medium">{nome}</span>
            <div className="flex flex-1 flex-wrap items-center gap-3">
              {doDia.length === 0 && <span className="text-sm text-zinc-400">Folga</span>}
              {doDia.map(({ h, indice }) => (
                <div key={indice} className="flex items-center gap-1 rounded-lg bg-zinc-100 px-2 py-1">
                  <input aria-label={`${nome}: início`} type="time" value={h.inicio} onChange={(e) => alterar(indice, { inicio: e.target.value })} className="rounded bg-white px-1 text-sm" />
                  <span className="text-zinc-400">–</span>
                  <input aria-label={`${nome}: fim`} type="time" value={h.fim} onChange={(e) => alterar(indice, { fim: e.target.value })} className="rounded bg-white px-1 text-sm" />
                  <button type="button" aria-label={`Remover período de ${nome}`} onClick={() => remover(indice)} className="px-1 text-zinc-500 hover:text-red-600">×</button>
                </div>
              ))}
            </div>
            <Button variant="ghost" type="button" onClick={() => adicionar(dia)}>+ Período</Button>
          </div>
        );
      })}

      <Button onClick={salvar} loading={definir.isPending}>Salvar horários</Button>
    </div>
  );
}
