import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select, type SelectOption } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import { formatarDataHora, formatarMoeda } from "../../models/formatadores";
import { calcularDiarias, calcularValorLocacao, dataHoraAgora, type Locacao } from "../../models/Locacao";
import { descricaoVeiculo, valorDiariaDoVeiculo, type Veiculo } from "../../models/Veiculo";
import { niveisCombustivel, type NivelCombustivel } from "../../models/Vistoria";
import { categoriaService } from "../../service/categoriaService";
import { locacaoService } from "../../service/locacaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";
import { vistoriaService } from "../../service/vistoriaService";

interface FormDevolucao {
  dataDevolucaoReal: string;
  kmDevolucao: number;
  nivelCombustivel: NivelCombustivel;
  observacoes: string;
}

// Dados da locação carregados da API
interface Contexto {
  locacao: Locacao;
  veiculo: Veiculo;
  descricao: string;
  valorDiaria: number;
}

const opcoesCombustivel: SelectOption[] = niveisCombustivel.map((n) => ({ value: n, label: n }));

export function DevolucaoForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [contexto, setContexto] = useState<Contexto | null>(null);
  const [form, setForm] = useState<FormDevolucao>({
    dataDevolucaoReal: dataHoraAgora(),
    kmDevolucao: 0,
    nivelCombustivel: "CHEIO",
    observacoes: "",
  });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    if (id === undefined) {
      return;
    }
    const carregar = async (): Promise<void> => {
      try {
        const locacao = await locacaoService.buscarPorId(id);
        const veiculo = await veiculoService.buscarPorId(locacao.veiculoId);
        const modelos = await modeloService.listar();
        const marcas = await marcaService.listar();
        const categorias = await categoriaService.listar();

        setContexto({
          locacao,
          veiculo,
          descricao: descricaoVeiculo(veiculo, modelos, marcas),
          valorDiaria: valorDiariaDoVeiculo(veiculo, modelos, categorias),
        });
        // Sugere o km de retirada como ponto de partida
        setForm((atual) => ({ ...atual, kmDevolucao: locacao.kmRetirada }));
      } catch {
        setMensagem({ tipo: "danger", texto: "Não foi possível carregar a locação." });
      }
    };
    void carregar();
  }, [id]);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ): void => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: name === "kmDevolucao" ? Number(value) : value });
    setErros({ ...erros, [name]: "" });
  };

  if (contexto === null) {
    return mensagem ? (
      <Alert type={mensagem.tipo} message={mensagem.texto} />
    ) : (
      <p className="text-muted">Carregando...</p>
    );
  }

  const { locacao, veiculo, descricao, valorDiaria } = contexto;

  if (locacao.status !== "ABERTA") {
    return (
      <>
        <Alert type="warning" message="Só é possível registrar a devolução de uma locação em aberto." />
        <Button label="Voltar" variant="secondary" onClick={() => navigate(`/locacoes/${id}`)} />
      </>
    );
  }

  // RF11: recalcula o valor total com a data de devolução real
  const diariasReais = calcularDiarias(locacao.dataRetirada, form.dataDevolucaoReal);
  const novoValorTotal = calcularValorLocacao(diariasReais, valorDiaria);

  const validar = (): Record<string, string> => {
    const novosErros: Record<string, string> = {};
    if (form.dataDevolucaoReal === "") {
      novosErros.dataDevolucaoReal = "Informe a data e hora da devolução.";
    } else if (
      new Date(form.dataDevolucaoReal).getTime() <= new Date(locacao.dataRetirada).getTime()
    ) {
      novosErros.dataDevolucaoReal = "A devolução deve ser posterior à retirada.";
    }
    // RN04: o km de devolução não pode ser menor que o km de retirada
    if (!(form.kmDevolucao >= locacao.kmRetirada)) {
      novosErros.kmDevolucao = `O km de devolução não pode ser menor que o km de retirada (${locacao.kmRetirada.toLocaleString("pt-BR")} km) (RN04).`;
    }
    return novosErros;
  };

  const finalizar = async (): Promise<void> => {
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0 || id === undefined || veiculo.id === undefined) {
      return;
    }

    try {
      // 1) Finaliza a locação com data e km reais e o valor recalculado
      const finalizada: Locacao = {
        ...locacao,
        dataDevolucaoReal: form.dataDevolucaoReal,
        kmDevolucao: form.kmDevolucao,
        valorTotal: novoValorTotal,
        status: "FINALIZADA",
      };
      await locacaoService.atualizar(id, finalizada);

      // 2) Registra a vistoria de devolução
      await vistoriaService.criar({
        tipo: "DEVOLUCAO",
        data: form.dataDevolucaoReal,
        km: form.kmDevolucao,
        nivelCombustivel: form.nivelCombustivel,
        observacoes: form.observacoes.trim(),
        locacaoId: id,
      });

      // 3) Atualiza o km rodado do veículo
      await veiculoService.atualizar(veiculo.id, { ...veiculo, kmRodado: form.kmDevolucao });

      const sucesso: Mensagem = {
        tipo: "success",
        texto: `Locação finalizada. Valor total: ${formatarMoeda(novoValorTotal)}.`,
      };
      navigate(`/locacoes/${id}`, { state: { mensagem: sucesso } });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao registrar a devolução." });
    }
  };

  return (
    <Card title="Registrar devolução">
      {mensagem && (
        <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
      )}

      <p>
        Veículo: <strong>{descricao}</strong>
        <br />
        Retirada: <strong>{formatarDataHora(locacao.dataRetirada)}</strong> com{" "}
        <strong>{locacao.kmRetirada.toLocaleString("pt-BR")} km</strong>
        <br />
        Devolução prevista: <strong>{formatarDataHora(locacao.dataDevolucaoPrevista)}</strong>
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void finalizar();
        }}
      >
        <div className="row">
          <div className="col-md-4">
            <Input
              label="Data e hora da devolução"
              name="dataDevolucaoReal"
              type="datetime-local"
              value={form.dataDevolucaoReal}
              onChange={handleChange}
              error={erros.dataDevolucaoReal}
            />
          </div>
          <div className="col-md-4">
            <Input
              label="Km de devolução"
              name="kmDevolucao"
              type="number"
              min={0}
              value={form.kmDevolucao}
              onChange={handleChange}
              error={erros.kmDevolucao}
            />
          </div>
          <div className="col-md-4">
            <Select
              label="Nível de combustível"
              name="nivelCombustivel"
              value={form.nivelCombustivel}
              options={opcoesCombustivel}
              onChange={handleChange}
            />
          </div>
        </div>
        <TextArea
          label="Observações da vistoria de devolução"
          name="observacoes"
          value={form.observacoes}
          onChange={handleChange}
          placeholder="Ex.: veículo devolvido sem avarias"
        />

        <div className="alert alert-info">
          Valor previsto: <strong>{formatarMoeda(locacao.valorTotal)}</strong> — Valor total com a
          devolução informada: <strong>{formatarMoeda(novoValorTotal)}</strong> ({diariasReais}{" "}
          diária(s) x {formatarMoeda(valorDiaria)})
        </div>

        <div className="d-flex gap-2">
          <Button label="Finalizar locação" type="submit" variant="success" />
          <Button
            label="Cancelar"
            variant="secondary"
            onClick={() => navigate(`/locacoes/${id}`)}
          />
        </div>
      </form>
    </Card>
  );
}
