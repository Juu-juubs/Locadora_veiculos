import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select, type SelectOption } from "../../components/Select";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { veiculoInicial, type Veiculo } from "../../models/Veiculo";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";

const CAMPOS_NUMERICOS = ["anoFabricacao", "kmRodado"];

export function VeiculoForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [veiculo, setVeiculo] = useState<Veiculo>(veiculoInicial);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    const carregar = async (): Promise<void> => {
      try {
        setModelos(await modeloService.listar());
        setMarcas(await marcaService.listar());
        if (id !== undefined) {
          setVeiculo(await veiculoService.buscarPorId(id));
        }
      } catch {
        setMensagem({ tipo: "danger", texto: "Erro ao carregar os dados do formulário." });
      }
    };
    void carregar();
  }, [id]);

  // RF04: o modelo é escolhido em um campo select ("Gol (Volkswagen)")
  const opcoesModelo: SelectOption[] = modelos.map((modelo) => ({
    value: modelo.id ?? "",
    label: `${modelo.nome} (${marcas.find((m) => m.id === modelo.marcaId)?.nome ?? "-"})`,
  }));

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>): void => {
    const { name, value } = e.target;
    setVeiculo({ ...veiculo, [name]: CAMPOS_NUMERICOS.includes(name) ? Number(value) : value });
    setErros({ ...erros, [name]: "" });
  };

  const validarCampos = (): Record<string, string> => {
    const novosErros: Record<string, string> = {};
    const anoMaximo = new Date().getFullYear() + 1;
    if (!/^[A-HJ-NPR-Z0-9]{17}$/i.test(veiculo.chassi.trim())) {
      novosErros.chassi = "O chassi deve ter 17 caracteres (letras e números, sem I, O e Q).";
    }
    if (!/^[A-Z]{3}\d[A-Z0-9]\d{2}$/i.test(veiculo.placa.trim())) {
      novosErros.placa = "Placa inválida. Use o formato ABC1D23 ou ABC1234.";
    }
    if (!(veiculo.anoFabricacao >= 1980 && veiculo.anoFabricacao <= anoMaximo)) {
      novosErros.anoFabricacao = `Informe um ano entre 1980 e ${anoMaximo}.`;
    }
    if (veiculo.cor.trim() === "") {
      novosErros.cor = "A cor é obrigatória.";
    }
    if (!(veiculo.kmRodado >= 0)) {
      novosErros.kmRodado = "A quilometragem não pode ser negativa.";
    }
    if (veiculo.modeloId === "") {
      novosErros.modeloId = "Selecione o modelo.";
    }
    return novosErros;
  };

  const salvar = async (): Promise<void> => {
    const novosErros = validarCampos();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    const dados: Veiculo = {
      ...veiculo,
      chassi: veiculo.chassi.trim().toUpperCase(),
      placa: veiculo.placa.trim().toUpperCase(),
      cor: veiculo.cor.trim(),
    };

    try {
      // RF04: placa e chassi não podem se repetir
      const comMesmaPlaca = await veiculoService.buscarPorPlaca(dados.placa);
      const comMesmoChassi = await veiculoService.buscarPorChassi(dados.chassi);
      const errosUnicos: Record<string, string> = {};
      if (comMesmaPlaca !== undefined && comMesmaPlaca.id !== id) {
        errosUnicos.placa = "Já existe um veículo com essa placa.";
      }
      if (comMesmoChassi !== undefined && comMesmoChassi.id !== id) {
        errosUnicos.chassi = "Já existe um veículo com esse chassi.";
      }
      if (Object.keys(errosUnicos).length > 0) {
        setErros(errosUnicos);
        return;
      }

      if (id === undefined) {
        await veiculoService.criar(dados);
      } else {
        await veiculoService.atualizar(id, dados);
      }
      const sucesso: Mensagem = {
        tipo: "success",
        texto: `Veículo ${dados.placa} ${id === undefined ? "cadastrado" : "atualizado"} com sucesso.`,
      };
      navigate("/veiculos", { state: { mensagem: sucesso } });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao salvar o veículo." });
    }
  };

  return (
    <Card title={id === undefined ? "Novo veículo" : "Editar veículo"}>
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
            <Input
              label="Chassi"
              name="chassi"
              value={veiculo.chassi}
              onChange={handleChange}
              placeholder="17 caracteres"
              error={erros.chassi}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Placa"
              name="placa"
              value={veiculo.placa}
              onChange={handleChange}
              placeholder="ABC1D23"
              error={erros.placa}
            />
          </div>
          <div className="col-md-6">
            <Select
              label="Modelo"
              name="modeloId"
              value={veiculo.modeloId}
              options={opcoesModelo}
              onChange={handleChange}
              error={erros.modeloId}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Cor"
              name="cor"
              value={veiculo.cor}
              onChange={handleChange}
              error={erros.cor}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Ano de fabricação"
              name="anoFabricacao"
              type="number"
              value={veiculo.anoFabricacao}
              onChange={handleChange}
              error={erros.anoFabricacao}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Quilometragem rodada (km)"
              name="kmRodado"
              type="number"
              min={0}
              value={veiculo.kmRodado}
              onChange={handleChange}
              error={erros.kmRodado}
            />
          </div>
        </div>
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/veiculos")} />
        </div>
      </form>
    </Card>
  );
}
