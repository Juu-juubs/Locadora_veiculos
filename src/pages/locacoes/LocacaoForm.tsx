import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select, type SelectOption } from "../../components/Select";
import { TextArea } from "../../components/TextArea";
import { cnhVencida, type Cliente } from "../../models/Cliente";
import type { Categoria } from "../../models/Categoria";
import { gerarNumeroContrato, termosPadrao } from "../../models/Contrato";
import { formatarData, formatarMoeda } from "../../models/formatadores";
import {
  calcularDiarias,
  calcularValorLocacao,
  dataHoje,
  dataHoraAgora,
  type Locacao,
} from "../../models/Locacao";
import type { Manutencao } from "../../models/Manutencao";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import {
  descricaoVeiculo,
  statusVeiculo,
  valorDiariaDoVeiculo,
  type Veiculo,
} from "../../models/Veiculo";
import { niveisCombustivel, type NivelCombustivel } from "../../models/Vistoria";
import { categoriaService } from "../../service/categoriaService";
import { clienteService } from "../../service/clienteService";
import { contratoService } from "../../service/contratoService";
import { locacaoService } from "../../service/locacaoService";
import { manutencaoService } from "../../service/manutencaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";
import { vistoriaService } from "../../service/vistoriaService";

// Campos preenchidos pelo usuário ao registrar a locação
interface FormLocacao {
  clienteId: string;
  veiculoId: string;
  dataRetirada: string;
  dataDevolucaoPrevista: string;
  nivelCombustivel: NivelCombustivel;
  observacoes: string;
}

export function LocacaoForm() {
  const navigate = useNavigate();

  const [form, setForm] = useState<FormLocacao>({
    clienteId: "",
    veiculoId: "",
    dataRetirada: dataHoraAgora(),
    dataDevolucaoPrevista: "",
    nivelCombustivel: "CHEIO",
    observacoes: "",
  });
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [locacoes, setLocacoes] = useState<Locacao[]>([]);
  const [manutencoes, setManutencoes] = useState<Manutencao[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    const carregar = async (): Promise<void> => {
      try {
        setClientes(await clienteService.listar());
        setVeiculos(await veiculoService.listar());
        setModelos(await modeloService.listar());
        setMarcas(await marcaService.listar());
        setCategorias(await categoriaService.listar());
        setLocacoes(await locacaoService.listar());
        setManutencoes(await manutencaoService.listar());
      } catch {
        setMensagem({ tipo: "danger", texto: "Erro ao carregar os dados do formulário." });
      }
    };
    void carregar();
  }, []);

  const opcoesCliente: SelectOption[] = clientes.map((c) => ({
    value: c.id ?? "",
    label: c.nome,
  }));

  // RF07 / RN01: só aparecem veículos disponíveis (sem locação aberta e fora de manutenção)
  const opcoesVeiculo: SelectOption[] = veiculos
    .filter((v) => statusVeiculo(v.id, locacoes, manutencoes) === "DISPONIVEL")
    .map((v) => ({ value: v.id ?? "", label: descricaoVeiculo(v, modelos, marcas) }));

  const opcoesCombustivel: SelectOption[] = niveisCombustivel.map((n) => ({ value: n, label: n }));

  // RF08: nº de diárias x valor da diária da categoria do veículo
  const veiculoSelecionado = veiculos.find((v) => v.id === form.veiculoId);
  const valorDiaria = veiculoSelecionado
    ? valorDiariaDoVeiculo(veiculoSelecionado, modelos, categorias)
    : 0;
  const diarias = calcularDiarias(form.dataRetirada, form.dataDevolucaoPrevista);
  const valorPrevisto = calcularValorLocacao(diarias, valorDiaria);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ): void => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setErros({ ...erros, [name]: "" });
  };

  const validar = (): Record<string, string> => {
    const novosErros: Record<string, string> = {};

    if (form.clienteId === "") {
      novosErros.clienteId = "Selecione o cliente.";
    } else {
      const cliente = clientes.find((c) => c.id === form.clienteId);
      // RN03: não permitir locação para cliente com CNH vencida
      if (cliente && cnhVencida(cliente.validadeCnh)) {
        novosErros.clienteId = `A CNH de ${cliente.nome} venceu em ${formatarData(cliente.validadeCnh)}. Não é possível registrar a locação (RN03).`;
      }
    }

    if (form.veiculoId === "") {
      novosErros.veiculoId = "Selecione um veículo disponível.";
    }
    if (form.dataRetirada === "") {
      novosErros.dataRetirada = "Informe a data de retirada.";
    }
    if (form.dataDevolucaoPrevista === "") {
      novosErros.dataDevolucaoPrevista = "Informe a data de devolução prevista.";
    } else if (
      form.dataRetirada !== "" &&
      new Date(form.dataDevolucaoPrevista).getTime() <= new Date(form.dataRetirada).getTime()
    ) {
      // RN02: a devolução prevista deve ser posterior à retirada
      novosErros.dataDevolucaoPrevista =
        "A devolução prevista deve ser posterior à data de retirada (RN02).";
    }
    return novosErros;
  };

  const salvar = async (): Promise<void> => {
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0 || veiculoSelecionado === undefined) {
      return;
    }

    try {
      // RN01: confere de novo na API se o veículo já tem locação em aberto
      const doVeiculo = await locacaoService.listarPorVeiculo(form.veiculoId);
      if (doVeiculo.some((l) => l.status === "ABERTA")) {
        setErros({ veiculoId: "Este veículo já possui uma locação em aberto (RN01)." });
        return;
      }

      // 1) Locação (o km de retirada é o km atual do veículo)
      const nova: Locacao = {
        dataRetirada: form.dataRetirada,
        dataDevolucaoPrevista: form.dataDevolucaoPrevista,
        kmRetirada: veiculoSelecionado.kmRodado,
        valorTotal: valorPrevisto,
        status: "ABERTA",
        clienteId: form.clienteId,
        veiculoId: form.veiculoId,
      };
      const criada = await locacaoService.criar(nova);
      if (criada.id === undefined) {
        throw new Error("A API não devolveu o id da locação.");
      }

      // 2) RF09: contrato gerado automaticamente, com número único e data de emissão
      await contratoService.criar({
        numero: gerarNumeroContrato(),
        dataEmissao: dataHoje(),
        termos: termosPadrao,
        locacaoId: criada.id,
      });

      // 3) RF10: vistoria de retirada
      await vistoriaService.criar({
        tipo: "RETIRADA",
        data: form.dataRetirada,
        km: veiculoSelecionado.kmRodado,
        nivelCombustivel: form.nivelCombustivel,
        observacoes: form.observacoes.trim(),
        locacaoId: criada.id,
      });

      const sucesso: Mensagem = {
        tipo: "success",
        texto: "Locação registrada. O contrato e a vistoria de retirada foram gerados.",
      };
      navigate(`/locacoes/${criada.id}`, { state: { mensagem: sucesso } });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao registrar a locação." });
    }
  };

  return (
    <Card title="Nova locação">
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
              label="Cliente"
              name="clienteId"
              value={form.clienteId}
              options={opcoesCliente}
              onChange={handleChange}
              error={erros.clienteId}
            />
          </div>
          <div className="col-md-6">
            <Select
              label="Veículo disponível"
              name="veiculoId"
              value={form.veiculoId}
              options={opcoesVeiculo}
              onChange={handleChange}
              error={erros.veiculoId}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Data e hora de retirada"
              name="dataRetirada"
              type="datetime-local"
              value={form.dataRetirada}
              onChange={handleChange}
              error={erros.dataRetirada}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Devolução prevista"
              name="dataDevolucaoPrevista"
              type="datetime-local"
              value={form.dataDevolucaoPrevista}
              onChange={handleChange}
              error={erros.dataDevolucaoPrevista}
            />
          </div>
        </div>

        <div className="alert alert-info">
          <div className="row text-center">
            <div className="col-4">
              <div className="small text-muted">Valor da diária</div>
              <strong>{formatarMoeda(valorDiaria)}</strong>
            </div>
            <div className="col-4">
              <div className="small text-muted">Diárias</div>
              <strong>{diarias}</strong>
            </div>
            <div className="col-4">
              <div className="small text-muted">Valor previsto</div>
              <strong>{formatarMoeda(valorPrevisto)}</strong>
            </div>
          </div>
        </div>

        <h6 className="mt-4">Vistoria de retirada</h6>
        <div className="row">
          <div className="col-md-4">
            <Input
              label="Km atual do veículo"
              name="kmRetirada"
              type="number"
              value={veiculoSelecionado?.kmRodado ?? 0}
              onChange={() => undefined}
              disabled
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
          label="Observações da vistoria"
          name="observacoes"
          value={form.observacoes}
          onChange={handleChange}
          placeholder="Ex.: arranhão leve no para-choque traseiro"
        />

        <div className="d-flex gap-2">
          <Button label="Registrar locação" type="submit" variant="success" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/locacoes")} />
        </div>
      </form>
    </Card>
  );
}
