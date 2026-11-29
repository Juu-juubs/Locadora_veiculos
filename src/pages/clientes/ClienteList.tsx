import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Modal } from "../../components/Modal";
import { Table, type Column } from "../../components/Table";
import { cnhVencida, type Cliente } from "../../models/Cliente";
import { formatarData } from "../../models/formatadores";
import { clienteService } from "../../service/clienteService";
import { locacaoService } from "../../service/locacaoService";

const colunas: Column<Cliente>[] = [
  { header: "Nome", render: (cliente) => cliente.nome },
  { header: "CPF", render: (cliente) => cliente.cpf },
  { header: "CNH", render: (cliente) => cliente.cnh },
  {
    header: "Validade da CNH",
    render: (cliente) => (
      <>
        {formatarData(cliente.validadeCnh)}{" "}
        {cnhVencida(cliente.validadeCnh) && <span className="badge text-bg-danger">Vencida</span>}
      </>
    ),
  },
  { header: "Telefone", render: (cliente) => cliente.telefone },
  { header: "E-mail", render: (cliente) => cliente.email },
];

export function ClienteList() {
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as { mensagem?: Mensagem } | null;

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [mensagem, setMensagem] = useState<Mensagem | null>(estado?.mensagem ?? null);
  const [clienteParaExcluir, setClienteParaExcluir] = useState<Cliente | null>(null);

  useEffect(() => {
    clienteService
      .listar()
      .then(setClientes)
      .catch(() =>
        setMensagem({
          tipo: "danger",
          texto: "Não foi possível carregar os clientes. Verifique se a API está rodando.",
        })
      );
  }, []);

  const confirmarExclusao = async (): Promise<void> => {
    const cliente = clienteParaExcluir;
    if (cliente === null || cliente.id === undefined) {
      return;
    }
    const id = cliente.id;
    setClienteParaExcluir(null);

    try {
      // RN06: cliente com locações vinculadas não pode ser excluído
      const locacoes = await locacaoService.listarPorCliente(id);
      if (locacoes.length > 0) {
        setMensagem({
          tipo: "warning",
          texto: `Não é possível excluir o cliente "${cliente.nome}": existem ${locacoes.length} locação(ões) vinculada(s) a ele.`,
        });
        return;
      }

      await clienteService.excluir(id);
      setClientes((atuais) => atuais.filter((c) => c.id !== id));
      setMensagem({ tipo: "success", texto: `Cliente "${cliente.nome}" excluído com sucesso.` });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao excluir o cliente." });
    }
  };

  return (
    <>
      <Card title="Clientes">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="text-muted">{clientes.length} cliente(s) cadastrado(s)</span>
          <Button label="Novo cliente" variant="success" onClick={() => navigate("/clientes/novo")} />
        </div>

        {mensagem && (
          <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
        )}

        <Table<Cliente>
          columns={colunas}
          data={clientes}
          onEdit={(cliente) => navigate(`/clientes/${cliente.id}`)}
          onDelete={(cliente) => setClienteParaExcluir(cliente)}
        />
      </Card>

      <Modal
        show={clienteParaExcluir !== null}
        title="Confirmar exclusão"
        onClose={() => setClienteParaExcluir(null)}
        onConfirm={() => {
          void confirmarExclusao();
        }}
        confirmLabel="Excluir"
      >
        Deseja realmente excluir o cliente <strong>{clienteParaExcluir?.nome}</strong>?
      </Modal>
    </>
  );
}
