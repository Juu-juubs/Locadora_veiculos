import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select, type SelectOption } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import { manutencaoInicial, type Manutencao } from "../../models/Manutencao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { descricaoVeiculo, type Veiculo } from "../../models/Veiculo";
import { manutencaoService } from "../../service/manutencaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";

export function ManutencaoForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [manutencao, setManutencao] = useState<Manutencao>(manutencaoInicial);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    const carregar = async (): Promise<void> => {
      try {
        setVeiculos(await veiculoService.listar());
        setModelos(await modeloService.listar());
        setMarcas(await marcaService.listar());
        if (id !== undefined) {
          setManutencao(await manutencaoService.buscarPorId(id));
        }
      } catch {
        setMensagem({ tipo: "danger", texto: "Erro ao carregar os dados do formulário." });
      }
    };
    void carregar();
  }, [id]);

  const opcoesVeiculo: SelectOption[] = veiculos.map((v) => ({
    value: v.id ?? "",
    label: descricaoVeiculo(v, modelos, marcas),
  }));

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ): void => {
    const { name, value } = e.target;
    setManutencao({ ...manutencao, [name]: name === "valor" ? Number(value) : value });
    setErros({ ...erros, [name]: "" });
  };

  const validar = (): Record<string, string> => {
    const novosErros: Record<string, string> = {};
    if (manutencao.veiculoId === "") {
      novosErros.veiculoId = "Selecione o veículo.";
    }
    if (manutencao.data === "") {
      novosErros.data = "Informe a data da manutenção.";
    }
    if (manutencao.descricao.trim() === "") {
      novosErros.descricao = "A descrição é obrigatória.";
    }
    if (!(manutencao.valor >= 0)) {
      novosErros.valor = "O valor não pode ser negativo.";
    }
    return novosErros;
  };

  const salvar = async (): Promise<void> => {
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    const dados: Manutencao = { ...manutencao, descricao: manutencao.descricao.trim() };
    try {
      if (id === undefined) {
        await manutencaoService.criar(dados);
      } else {
        await manutencaoService.atualizar(id, dados);
      }
      const sucesso: Mensagem = {
        tipo: "success",
        texto: `Manutenção ${id === undefined ? "cadastrada" : "atualizada"} com sucesso.`,
      };
      navigate(`/manutencoes?veiculoId=${dados.veiculoId}`, { state: { mensagem: sucesso } });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao salvar a manutenção." });
    }
  };

  return (
    <Card title={id === undefined ? "Nova manutenção" : "Editar manutenção"}>
      {mensagem && (
        <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void salvar();
        }}
      >
        <div className="row">
          <div className="col-md-6">
            <Select
              label="Veículo"
              name="veiculoId"
              value={manutencao.veiculoId}
              options={opcoesVeiculo}
              onChange={handleChange}
              error={erros.veiculoId}
            />
          </div>
          <div className="col-md-3">
            <Input
              label="Data"
              name="data"
              type="date"
              value={manutencao.data}
              onChange={handleChange}
              error={erros.data}
            />
          </div>
          <div className="col-md-3">
            <Input
              label="Valor (R$)"
              name="valor"
              type="number"
              min={0}
              step="0.01"
              value={manutencao.valor}
              onChange={handleChange}
              error={erros.valor}
            />
          </div>
        </div>
        <TextArea
          label="Descrição"
          name="descricao"
          value={manutencao.descricao}
          onChange={handleChange}
          placeholder="Ex.: Troca de óleo e filtros"
          error={erros.descricao}
        />
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/manutencoes")} />
        </div>
      </form>
    </Card>
  );
}
