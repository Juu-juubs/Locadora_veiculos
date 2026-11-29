import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Modal } from "../../components/Modal";
import { Table, type Column } from "../../components/Table";
import type { Locacao } from "../../models/Locacao";
import type { Manutencao } from "../../models/Manutencao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import {
  corStatusVeiculo,
  descricaoVeiculo,
  rotuloStatusVeiculo,
  statusVeiculo,
  type Veiculo,
} from "../../models/Veiculo";
import { locacaoService } from "../../service/locacaoService";
import { manutencaoService } from "../../service/manutencaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";

export function VeiculoList() {
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as { mensagem?: Mensagem } | null;

  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);
  const [mensagem, setMensagem] = useState<Mensagem | null>(estado?.mensagem ?? null);
  const [veiculoParaExcluir, setVeiculoParaExcluir] = useState<Veiculo | null>(null);

  useEffect(() => {
    const carregar = async (): Promise<void> => {
      try {
        setVeiculos(await veiculoService.listar());
        setModelos(await modeloService.listar());
        setMarcas(await marcaService.listar());
        setLocacoes(await locacaoService.listar());
        setManutencoes(await manutencaoService.listar());
      } catch {
        setMensagem({
          tipo: "danger",
          texto: "Não foi possível carregar os veículos. Verifique se a API está rodando.",
        });
      }
    };
    void carregar();
  }, []);

  const colunas: Column<Veiculo>[] = [
    { header: "Placa", render: (veiculo) => veiculo.placa },
    {
      header: "Modelo",
      render: (veiculo) => {
        const modelo = modelos.find((m) => m.id === veiculo.modeloId);
        const marca = marcas.find((m) => m.id === modelo?.marcaId);
        return `${modelo?.nome ?? "-"} (${marca?.nome ?? "-"})`;
      },
    },
    { header: "Cor", render: (veiculo) => veiculo.cor },
    { header: "Ano", render: (veiculo) => veiculo.anoFabricacao },
    { header: "Km", render: (veiculo) => veiculo.kmRodado.toLocaleString("pt-BR") },
    {
      // RF16: disponível, locado ou em manutenção
      header: "Situação",
      render: (veiculo) => {
        const status = statusVeiculo(veiculo.id, locacoes, manutencoes);
        return (
          <span className={`badge text-bg-${corStatusVeiculo[status]}`}>
            {rotuloStatusVeiculo[status]}
          </span>
        );
      },
    },
  ];

  const confirmarExclusao = async (): Promise<void> => {
    const veiculo = veiculoParaExcluir;
    if (veiculo === null || veiculo.id === undefined) {
      return;
    }
    const id = veiculo.id;
    setVeiculoParaExcluir(null);

    try {
      // RN06: veículo com locações ou manutenções vinculadas não pode ser excluído
      const locacoesDoVeiculo = await locacaoService.listarPorVeiculo(id);
      const manutencoesDoVeiculo = await manutencaoService.listarPorVeiculo(id);
      if (locacoesDoVeiculo.length > 0 || manutencoesDoVeiculo.length > 0) {
        setMensagem({
          tipo: "warning",
          texto: `Não é possível excluir o veículo ${veiculo.placa}: existem ${locacoesDoVeiculo.length} locação(ões) e ${manutencoesDoVeiculo.length} manutenção(ões) vinculada(s).`,
        });
        return;
      }

      await veiculoService.excluir(id);
      setVeiculos((atuais) => atuais.filter((v) => v.id !== id));
      setMensagem({ tipo: "success", texto: `Veículo ${veiculo.placa} excluído com sucesso.` });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao excluir o veículo." });
    }
  };

  return (
    <>
      <Card title="Veículos">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="text-muted">{veiculos.length} veículo(s) cadastrado(s)</span>
          <Button label="Novo veículo" variant="success" onClick={() => navigate("/veiculos/novo")} />
        </div>

        {mensagem && (
          <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
        )}

        <Table<Veiculo>
          columns={colunas}
          data={veiculos}
          actions={(veiculo) => (
            <Button
              label="Manutenções"
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/manutencoes?veiculoId=${veiculo.id}`)}
            />
          )}
          onEdit={(veiculo) => navigate(`/veiculos/${veiculo.id}`)}
          onDelete={(veiculo) => setVeiculoParaExcluir(veiculo)}
        />
      </Card>

      <Modal
        show={veiculoParaExcluir !== null}
        title="Confirmar exclusão"
        onClose={() => setVeiculoParaExcluir(null)}
        onConfirm={() => {
          void confirmarExclusao();
        }}
        confirmLabel="Excluir"
      >
        Deseja realmente excluir o veículo{" "}
        <strong>
          {veiculoParaExcluir ? descricaoVeiculo(veiculoParaExcluir, modelos, marcas) : ""}
        </strong>
        ?
      </Modal>
    </>
  );
}
