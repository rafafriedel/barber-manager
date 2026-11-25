import { Alert, Card, Loading, PageHeader } from '../../shared/ui';
import { useUsuario } from '../auth/AuthContext';
import { useBarbeiros } from './api';
import { HorariosEditor } from './HorariosEditor';

/** "Registrar Horário de Trabalho" para o próprio barbeiro. */
export function MeusHorariosPage() {
  const { barbeiroId } = useUsuario();
  const barbeiros = useBarbeiros();
  const meu = barbeiros.data?.find((b) => b.id === barbeiroId);

  return (
    <>
      <PageHeader title="Meus horários" subtitle="Defina os períodos em que você atende em cada dia da semana." />
      {barbeiros.isLoading ? <Loading /> : meu ? (
        <Card><HorariosEditor barbeiro={meu} /></Card>
      ) : (
        <Alert>Perfil de barbeiro não encontrado.</Alert>
      )}
    </>
  );
}
