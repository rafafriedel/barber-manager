import { useState, type FormEvent } from 'react';
import { mensagemDeErro } from '../../shared/api/http';
import { Alert, Badge, Button, Card, Loading, PageHeader, Table, Td, TextField } from '../../shared/ui';
import { useAtualizarBarbeiro, useBarbeiros, useCadastrarBarbeiro } from './api';
import { HorariosEditor } from './HorariosEditor';

const FORM_VAZIO = { nome: '', email: '', telefone: '', senha: '', especialidade: '', comissaoPercentual: '40' };

export function BarbeirosPage() {
  const barbeiros = useBarbeiros();
  const cadastrar = useCadastrarBarbeiro();
  const atualizar = useAtualizarBarbeiro();
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoHorarios, setEditandoHorarios] = useState<number | null>(null);

  const campo = (nome: keyof typeof FORM_VAZIO) => ({
    value: form[nome],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [nome]: e.target.value })),
  });

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    await cadastrar
      .mutateAsync({ ...form, comissaoPercentual: Number(form.comissaoPercentual.replace(',', '.')) })
      .then(() => setForm(FORM_VAZIO))
      .catch(() => {});
  }

  function editarComissao(id: number, atual: number | undefined) {
    const resposta = window.prompt('Nova comissão (%):', String(atual ?? ''));
    if (resposta === null) return;
    const valor = Number(resposta.replace(',', '.'));
    if (Number.isNaN(valor) || valor < 0 || valor > 100) return window.alert('Informe um valor entre 0 e 100.');
    atualizar.mutate({ id, comissaoPercentual: valor });
  }

  const emEdicao = barbeiros.data?.find((b) => b.id === editandoHorarios);

  return (
    <>
      <PageHeader title="Barbeiros" subtitle="Cadastro, comissão e grade de horários da equipe." />
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <Card>
            {barbeiros.isLoading ? (
              <Loading />
            ) : (
              <>
                {atualizar.isError && <div className="mb-3"><Alert>{mensagemDeErro(atualizar.error)}</Alert></div>}
                <Table headers={['Nome', 'Especialidade', 'Comissão', 'Status', '']}>
                  {barbeiros.data?.map((b) => (
                    <tr key={b.id}>
                      <Td><p className="font-medium">{b.nome}</p><p className="text-xs text-zinc-500">{b.email}</p></Td>
                      <Td>{b.especialidade}</Td>
                      <Td>{b.comissaoPercentual}%</Td>
                      <Td><Badge tone={b.ativo ? 'green' : 'neutral'}>{b.ativo ? 'Ativo' : 'Inativo'}</Badge></Td>
                      <Td className="space-x-2 whitespace-nowrap text-right">
                        <Button variant="secondary" onClick={() => setEditandoHorarios(b.id)}>Horários</Button>
                        <Button variant="secondary" onClick={() => editarComissao(b.id, b.comissaoPercentual)}>Comissão</Button>
                        <Button variant="ghost" onClick={() => atualizar.mutate({ id: b.id, ativo: !b.ativo })}>{b.ativo ? 'Desativar' : 'Ativar'}</Button>
                      </Td>
                    </tr>
                  ))}
                </Table>
              </>
            )}
          </Card>

          <Card title="Novo barbeiro">
            <form onSubmit={aoEnviar} className="space-y-4">
              {cadastrar.isError && <Alert>{mensagemDeErro(cadastrar.error)}</Alert>}
              <TextField label="Nome" required minLength={2} {...campo('nome')} />
              <TextField label="E-mail" type="email" required {...campo('email')} />
              <TextField label="Telefone" type="tel" required minLength={8} {...campo('telefone')} />
              <TextField label="Senha inicial" type="password" required minLength={8} autoComplete="new-password" {...campo('senha')} />
              <TextField label="Especialidade" required minLength={2} {...campo('especialidade')} />
              <TextField label="Comissão (%)" inputMode="decimal" required {...campo('comissaoPercentual')} />
              <Button type="submit" className="w-full" loading={cadastrar.isPending}>Cadastrar</Button>
            </form>
          </Card>
        </div>

        {emEdicao && (
          <Card title={`Horários de ${emEdicao.nome}`} actions={<Button variant="ghost" onClick={() => setEditandoHorarios(null)}>Fechar</Button>}>
            <HorariosEditor key={emEdicao.id} barbeiro={emEdicao} />
          </Card>
        )}
      </div>
    </>
  );
}
