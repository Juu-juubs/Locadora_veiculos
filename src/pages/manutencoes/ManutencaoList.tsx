import { useEffect, useState, type ChangeEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Modal } from "../../components/Modal";
import { Select, type SelectOption } from "../../components/Select";
import { Table, type Column } from "../../components/Table";
import { formatarData, formatarMoeda } from "../../models/formatadores";
import type { Manutencao } from "../../models/Manutencao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { descricaoVeiculo, type Veiculo } from "../../models/Veiculo";
import { manutencaoService } from "../../service/manutencaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";

export function ManutencaoList() {
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as { mensagem?: Mensagem } | null;
  const [parametros, setParametros] = useSearchParams();

  // RF05: histórico de manutenções de um veículo (filtro guardado na URL: ?veiculoId=...)
  const filtroVeiculo = parametros.get("veiculoId") ?? "";

  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [mensagem, setMensagem] = useState<Mensagem | null>(estado?.mensagem ?? null);
  const [manutencaoParaExcluir, setManutencaoParaExcluir] = useState<Manutencao | null>(null);

  useEffect(() => {
    const carregar = async (): Promise<void> => {
      try {
        setManutencoes(await manutencaoService.listar());
        setVeiculos(await veiculoService.listar());
        setModelos(await modeloService.listar());
        setMarcas(await marcaService.listar());
      } catch {
        setMensagem({
          tipo: "danger",
          texto: "Não foi possível carregar as manutenções. Verifique se a API está rodando.",
        });
      }
    };
    void carregar();
  }, []);

  const opcoesVeiculo: SelectOption[] = veiculos.map((v) => ({
    value: v.id ?? "",
    label: descricaoVeiculo(v, modelos, marcas),
  }));

  const filtradas = manutencoes
    .filter((m) => filtroVeiculo === "" || m.veiculoId === filtroVeiculo)
    .sort((a, b) => b.data.localeCompare(a.data));

  const totalGasto = filtradas.reduce((soma, m) => soma + m.valor, 0);

  const colunas: Column<Manutencao>[] = [
    { header: "Data", render: (m) => formatarData(m.data) },
    {
      header: "Veículo",
      render: (m) => {
        const veiculo = veiculos.find((v) => v.id === m.veiculoId);
        return veiculo ? descricaoVeiculo(veiculo, modelos, marcas) : "-";
      },
    },
    { header: "Descrição", render: (m) => m.descricao },
    { header: "Valor", render: (m) => formatarMoeda(m.valor) },
  ];

  const mudarFiltro = (e: ChangeEvent<HTMLSelectElement>): void => {
    const valor = e.target.value;
    setParametros(valor === "" ? {} : { veiculoId: valor });
  };

  const confirmarExclusao = async (): Promise<void> => {
    const manutencao = manutencaoParaExcluir;
    if (manutencao === null || manutencao.id === undefined) {
      return;
    }
    const id = manutencao.id;
    setManutencaoParaExcluir(null);

    try {
      await manutencaoService.excluir(id);
      setManutencoes((atuais) => atuais.filter((m) => m.id !== id));
      setMensagem({ tipo: "success", texto: "Manutenção excluída com sucesso." });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao excluir a manutenção." });
    }
  };

  return (
    <>
      <Card title="Manutenções">
        <div className="row align-items-end">
          <div className="col-md-8">
            <Select
              label="Histórico do veículo"
              name="filtroVeiculo"
              value={filtroVeiculo}
              options={opcoesVeiculo}
              placeholder="Todos os veículos"
              onChange={mudarFiltro}
            />
          </div>
          <div className="col-md-4 text-md-end mb-3">
            <Button
              label="Nova manutenção"
              variant="success"
              onClick={() => navigate("/manutencoes/novo")}
            />
          </div>
        </div>

        {mensagem && (
          <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
        )}

        <Table<Manutencao>
          columns={colunas}
          data={filtradas}
          onEdit={(m) => navigate(`/manutencoes/${m.id}`)}
          onDelete={(m) => setManutencaoParaExcluir(m)}
        />

        <p className="text-muted mb-0">
          {filtradas.length} manutenção(ões) — total gasto: <strong>{formatarMoeda(totalGasto)}</strong>
        </p>
      </Card>

      <Modal
        show={manutencaoParaExcluir !== null}
        title="Confirmar exclusão"
        onClose={() => setManutencaoParaExcluir(null)}
        onConfirm={() => {
          void confirmarExclusao();
        }}
        confirmLabel="Excluir"
      >
        Deseja realmente excluir a manutenção <strong>{manutencaoParaExcluir?.descricao}</strong>?
      </Modal>
    </>
  );
}
