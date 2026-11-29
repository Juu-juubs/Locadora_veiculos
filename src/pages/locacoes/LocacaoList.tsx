import { useEffect, useState, type ChangeEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Modal } from "../../components/Modal";
import { Select, type SelectOption } from "../../components/Select";
import { Table, type Column } from "../../components/Table";
import type { Cliente } from "../../models/Cliente";
import { formatarDataHora, formatarMoeda } from "../../models/formatadores";
import {
  corStatusLocacao,
  listaStatusLocacao,
  rotuloStatusLocacao,
  type Locacao,
} from "../../models/Locacao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { descricaoVeiculo, type Veiculo } from "../../models/Veiculo";
import { clienteService } from "../../service/clienteService";
import { locacaoService } from "../../service/locacaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";

export function LocacaoList() {
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as { mensagem?: Mensagem } | null;

  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [filtroStatus, setFiltroStatus] = useState("");
  const [filtroCliente, setFiltroCliente] = useState("");
  const [mensagem, setMensagem] = useState<Mensagem | null>(estado?.mensagem ?? null);
  const [locacaoParaCancelar, setLocacaoParaCancelar] = useState<Locacao | null>(null);

  useEffect(() => {
    const carregar = async (): Promise<void> => {
      try {
        setLocacoes(await locacaoService.listar());
        setClientes(await clienteService.listar());
        setVeiculos(await veiculoService.listar());
        setModelos(await modeloService.listar());
        setMarcas(await marcaService.listar());
      } catch {
        setMensagem({
          tipo: "danger",
          texto: "Não foi possível carregar as locações. Verifique se a API está rodando.",
        });
      }
    };
    void carregar();
  }, []);

  const opcoesStatus: SelectOption[] = listaStatusLocacao.map((status) => ({
    value: status,
    label: rotuloStatusLocacao[status],
  }));
  const opcoesCliente: SelectOption[] = clientes.map((c) => ({ value: c.id ?? "", label: c.nome }));

  // RF14: filtro por status e por cliente
  const filtradas = locacoes
    .filter((l) => filtroStatus === "" || l.status === filtroStatus)
    .filter((l) => filtroCliente === "" || l.clienteId === filtroCliente)
    .sort((a, b) => b.dataRetirada.localeCompare(a.dataRetirada));

  const colunas: Column<Locacao>[] = [
    {
      header: "Cliente",
      render: (l) => clientes.find((c) => c.id === l.clienteId)?.nome ?? "-",
    },
    {
      header: "Veículo",
      render: (l) => {
        const veiculo = veiculos.find((v) => v.id === l.veiculoId);
        return veiculo ? descricaoVeiculo(veiculo, modelos, marcas) : "-";
      },
    },
    { header: "Retirada", render: (l) => formatarDataHora(l.dataRetirada) },
    { header: "Devolução prevista", render: (l) => formatarDataHora(l.dataDevolucaoPrevista) },
    { header: "Valor", render: (l) => formatarMoeda(l.valorTotal) },
    {
      header: "Status",
      render: (l) => (
        <span className={`badge text-bg-${corStatusLocacao[l.status]}`}>
          {rotuloStatusLocacao[l.status]}
        </span>
      ),
    },
  ];

  const confirmarCancelamento = async (): Promise<void> => {
    const locacao = locacaoParaCancelar;
    if (locacao === null || locacao.id === undefined) {
      return;
    }
    const id = locacao.id;
    setLocacaoParaCancelar(null);

    try {
      const atualizada = await locacaoService.atualizar(id, { ...locacao, status: "CANCELADA" });
      setLocacoes((atuais) => atuais.map((l) => (l.id === id ? atualizada : l)));
      setMensagem({ tipo: "success", texto: "Locação cancelada. O veículo voltou a ficar disponível." });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao cancelar a locação." });
    }
  };

  return (
    <>
      <Card title="Locações">
        <div className="row align-items-end">
          <div className="col-md-4">
            <Select
              label="Status"
              name="filtroStatus"
              value={filtroStatus}
              options={opcoesStatus}
              placeholder="Todos"
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setFiltroStatus(e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <Select
              label="Cliente"
              name="filtroCliente"
              value={filtroCliente}
              options={opcoesCliente}
              placeholder="Todos"
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setFiltroCliente(e.target.value)}
            />
          </div>
          <div className="col-md-4 text-md-end mb-3">
            <Button label="Nova locação" variant="success" onClick={() => navigate("/locacoes/nova")} />
          </div>
        </div>

        {mensagem && (
          <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
        )}

        <Table<Locacao>
          columns={colunas}
          data={filtradas}
          emptyMessage="Nenhuma locação encontrada."
          actions={(locacao) => (
            <>
              <Button
                label="Detalhes"
                variant="primary"
                size="sm"
                onClick={() => navigate(`/locacoes/${locacao.id}`)}
              />
              {locacao.status === "ABERTA" && (
                <Button
                  label="Devolver"
                  variant="success"
                  size="sm"
                  onClick={() => navigate(`/locacoes/${locacao.id}/devolucao`)}
                />
              )}
              {locacao.status === "ABERTA" && (
                <Button
                  label="Cancelar"
                  variant="warning"
                  size="sm"
                  onClick={() => setLocacaoParaCancelar(locacao)}
                />
              )}
            </>
          )}
        />
        <p className="text-muted mb-0">{filtradas.length} locação(ões) exibida(s)</p>
      </Card>

      <Modal
        show={locacaoParaCancelar !== null}
        title="Cancelar locação"
        onClose={() => setLocacaoParaCancelar(null)}
        onConfirm={() => {
          void confirmarCancelamento();
        }}
        confirmLabel="Cancelar locação"
        cancelLabel="Voltar"
      >
        Deseja realmente cancelar esta locação? O veículo ficará disponível novamente.
      </Modal>
    </>
  );
}
