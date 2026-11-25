import { useState, type FormEvent } from 'react';
import { mensagemDeErro } from '../../shared/api/http';
import type { Servico } from '../../shared/api/types';
import { centavosParaReais, formatarMoeda, reaisParaCentavos } from '../../shared/lib/format';
import { Alert, Badge, Button, Card, Loading, PageHeader, Table, Td, TextField } from '../../shared/ui';
import { useAtualizarServico, useCadastrarServico, useServicos } from './api';

const FORM_VAZIO = { nome: '', duracaoMinutos: '30', preco: '' };

export function ServicosPage() {
  const servicos = useServicos();
  const cadastrar = useCadastrarServico();
  const atualizar = useAtualizarServico();
  const [form, setForm] = useState(FORM_VAZIO);
  const [erroLocal, setErroLocal] = useState<string | null>(null);

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErroLocal(null);
    const precoCentavos = reaisParaCentavos(form.preco);
    if (Number.isNaN(precoCentavos) || precoCentavos < 0) return setErroLocal('Informe um preço válido, ex.: 45,00.');
    await cadastrar
      .mutateAsync({ nome: form.nome, duracaoMinutos: Number(form.duracaoMinutos), precoCentavos })
      .then(() => setForm(FORM_VAZIO))
      .catch(() => {});
  }

  function editarPreco(s: Servico) {
    const resposta = window.prompt(`Novo preço de "${s.nome}" (R$):`, centavosParaReais(s.precoCentavos));
    if (resposta === null) return;
    const precoCentavos = reaisParaCentavos(resposta);
    if (Number.isNaN(precoCentavos) || precoCentavos < 0) return setErroLocal('Preço inválido.');
    setErroLocal(null);
    atualizar.mutate({ id: s.id, precoCentavos });
  }

  const erro = erroLocal ?? (cadastrar.isError ? mensagemDeErro(cadastrar.error) : null) ?? (atualizar.isError ? mensagemDeErro(atualizar.error) : null);

  return (
    <>
      <PageHeader title="Serviços" subtitle="Catálogo de serviços oferecidos pela barbearia." />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          {servicos.isLoading ? (
            <Loading />
          ) : (
            <Table headers={['Serviço', 'Duração', 'Preço', 'Status', '']}>
              {servicos.data?.map((s) => (
                <tr key={s.id}>
                  <Td className="font-medium">{s.nome}</Td>
                  <Td>{s.duracaoMinutos} min</Td>
                  <Td>{formatarMoeda(s.precoCentavos)}</Td>
                  <Td><Badge tone={s.ativo ? 'green' : 'neutral'}>{s.ativo ? 'Ativo' : 'Inativo'}</Badge></Td>
                  <Td className="space-x-2 whitespace-nowrap text-right">
                    <Button variant="secondary" onClick={() => editarPreco(s)}>Preço</Button>
                    <Button variant="ghost" onClick={() => atualizar.mutate({ id: s.id, ativo: !s.ativo })}>{s.ativo ? 'Desativar' : 'Ativar'}</Button>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <Card title="Novo serviço">
          <form onSubmit={aoEnviar} className="space-y-4">
            {erro && <Alert>{erro}</Alert>}
            <TextField label="Nome" required minLength={2} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            <TextField label="Duração (minutos)" type="number" min={5} max={480} step={5} required value={form.duracaoMinutos} onChange={(e) => setForm({ ...form, duracaoMinutos: e.target.value })} />
            <TextField label="Preço (R$)" inputMode="decimal" placeholder="45,00" required value={form.preco} onChange={(e) => setForm({ ...form, preco: e.target.value })} />
            <Button type="submit" className="w-full" loading={cadastrar.isPending}>Cadastrar</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
