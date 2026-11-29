import { useEffect, useState, type ChangeEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select, type SelectOption } from "../../components/Select";
import { Table, type Column } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import type { Cliente } from "../../models/Cliente";
import type { Contrato } from "../../models/Contrato";
import { formatarData, formatarDataHora, formatarMoeda } from "../../models/formatadores";
import {
  corStatusLocacao,
  dataHoje,
  dataHoraAgora,
  rotuloStatusLocacao,
  type Locacao,
} from "../../models/Locacao";
import { gerarNumeroNotaFiscal, type NotaFiscal } from "../../models/NotaFiscal";
import {
  listaFormasPagamento,
  listaStatusPagamento,
  pagamentoInicial,
  rotuloFormaPagamento,
  rotuloStatusPagamento,
  type Pagamento,
} from "../../models/Pagamento";
import { descricaoVeiculo, type Veiculo } from "../../models/Veiculo";
import { rotuloTipoVistoria, type Vistoria } from "../../models/Vistoria";
import { categoriaService } from "../../service/categoriaService";
import { clienteService } from "../../service/clienteService";
import { contratoService } from "../../service/contratoService";
import { locacaoService } from "../../service/locacaoService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { notaFiscalService } from "../../service/notaFiscalService";
import { pagamentoService } from "../../service/pagamentoService";
import { veiculoService } from "../../service/veiculoService";
import { vistoriaService } from "../../service/vistoriaService";

// Tudo o que a tela de detalhes precisa mostrar (RF15)
interface DadosDetalhe {
  locacao: Locacao;
  cliente: Cliente;
  veiculo: Veiculo;
  descricaoDoVeiculo: string;
  categoria?: Categoria;
  contrato?: Contrato;
  vistorias: Vistoria[];
  pagamentos: Pagamento[];
  notaFiscal?: NotaFiscal;
}

const colunasVistoria: Column<Vistoria>[] = [
  { header: "Tipo", render: (v) => rotuloTipoVistoria[v.tipo] },
  { header: "Data", render: (v) => formatarDataHora(v.data) },
  { header: "Km", render: (v) => v.km.toLocaleString("pt-BR") },
  { header: "Combustível", render: (v) => v.nivelCombustivel },
  { header: "Observações", render: (v) => v.observacoes || "-" },
];

const colunasPagamento: Column<Pagamento>[] = [
  { header: "Data", render: (p) => formatarDataHora(p.data) },
  { header: "Valor", render: (p) => formatarMoeda(p.valor) },
  { header: "Forma", render: (p) => rotuloFormaPagamento[p.forma] },
  { header: "Status", render: (p) => rotuloStatusPagamento[p.status] },
];

const opcoesForma: SelectOption[] = listaFormasPagamento.map((f) => ({
  value: f,
  label: rotuloFormaPagamento[f],
}));
const opcoesStatusPagamento: SelectOption[] = listaStatusPagamento.map((s) => ({
  value: s,
  label: rotuloStatusPagamento[s],
}));

export function LocacaoDetalhe() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as { mensagem?: Mensagem } | null;

  const [dados, setDados] = useState<DadosDetalhe | null>(null);
  const [versao, setVersao] = useState(0); // aumenta para recarregar os dados depois de uma alteração
  const [mensagem, setMensagem] = useState<Mensagem | null>(estado?.mensagem ?? null);

  const [mostrarFormPagamento, setMostrarFormPagamento] = useState(false);
  const [pagamento, setPagamento] = useState<Pagamento>({
    ...pagamentoInicial,
    data: dataHoraAgora(),
  });
  const [errosPagamento, setErrosPagamento] = useState<Record<string, string>>({});

  useEffect(() => {
    if (id === undefined) {
      return;
    }
    const carregar = async (): Promise<void> => {
      try {
        const locacao = await locacaoService.buscarPorId(id);
        const cliente = await clienteService.buscarPorId(locacao.clienteId);
        const veiculo = await veiculoService.buscarPorId(locacao.veiculoId);
        const modelos = await modeloService.listar();
        const marcas = await marcaService.listar();
        const categorias = await categoriaService.listar();
        const modelo = modelos.find((m) => m.id === veiculo.modeloId);

        setDados({
          locacao,
          cliente,
          veiculo,
          descricaoDoVeiculo: descricaoVeiculo(veiculo, modelos, marcas),
          categoria: categorias.find((c) => c.id === modelo?.categoriaId),
          contrato: await contratoService.buscarPorLocacao(id),
          vistorias: await vistoriaService.listarPorLocacao(id),
          pagamentos: await pagamentoService.listarPorLocacao(id),
          notaFiscal: await notaFiscalService.buscarPorLocacao(id),
        });
      } catch {
        setMensagem({ tipo: "danger", texto: "Não foi possível carregar a locação." });
      }
    };
    void carregar();
  }, [id, versao]);

  const handlePagamento = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>): void => {
    const { name, value } = e.target;
    setPagamento({ ...pagamento, [name]: name === "valor" ? Number(value) : value });
    setErrosPagamento({ ...errosPagamento, [name]: "" });
  };

  // RF12: mais de um pagamento por locação (caução, saldo...)
  const salvarPagamento = async (): Promise<void> => {
    if (id === undefined) {
      return;
    }
    const novosErros: Record<string, string> = {};
    if (!(pagamento.valor > 0)) {
      novosErros.valor = "Informe um valor maior que zero.";
    }
    if (pagamento.data === "") {
      novosErros.data = "Informe a data do pagamento.";
    }
    setErrosPagamento(novosErros);
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    try {
      await pagamentoService.criar({ ...pagamento, locacaoId: id });
      setPagamento({ ...pagamentoInicial, data: dataHoraAgora() });
      setMostrarFormPagamento(false);
      setVersao((v) => v + 1);
      setMensagem({ tipo: "success", texto: "Pagamento registrado com sucesso." });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao registrar o pagamento." });
    }
  };

  // RF13 / RN05: a nota fiscal só é emitida para locação finalizada, e uma por locação
  const emitirNotaFiscal = async (): Promise<void> => {
    if (id === undefined || dados === null) {
      return;
    }
    if (dados.locacao.status !== "FINALIZADA") {
      setMensagem({
        tipo: "warning",
        texto: "A nota fiscal só pode ser emitida para locações finalizadas (RN05).",
      });
      return;
    }
    if (dados.notaFiscal !== undefined) {
      setMensagem({ tipo: "warning", texto: "Esta locação já possui nota fiscal." });
      return;
    }

    try {
      await notaFiscalService.criar({
        numero: gerarNumeroNotaFiscal(),
        serie: "1",
        dataEmissao: dataHoje(),
        valor: dados.locacao.valorTotal,
        locacaoId: id,
      });
      setVersao((v) => v + 1);
      setMensagem({ tipo: "success", texto: "Nota fiscal emitida com sucesso." });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao emitir a nota fiscal." });
    }
  };

  if (dados === null) {
    return mensagem ? (
      <Alert type={mensagem.tipo} message={mensagem.texto} />
    ) : (
      <p className="text-muted">Carregando...</p>
    );
  }

  const { locacao, cliente, contrato, vistorias, pagamentos, notaFiscal } = dados;
  const totalPago = pagamentos
    .filter((p) => p.status === "PAGO")
    .reduce((soma, p) => soma + p.valor, 0);
  const saldo = locacao.valorTotal - totalPago;

  return (
    <>
      <div className="d-flex gap-2 mb-3">
        <Button label="Voltar para a lista" variant="secondary" onClick={() => navigate("/locacoes")} />
        {locacao.status === "ABERTA" && (
          <Button
            label="Registrar devolução"
            variant="success"
            onClick={() => navigate(`/locacoes/${id}/devolucao`)}
          />
        )}
      </div>

      {mensagem && (
        <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
      )}

      <Card title="Dados da locação">
        <dl className="row mb-0">
          <dt className="col-sm-4">Status</dt>
          <dd className="col-sm-8">
            <span className={`badge text-bg-${corStatusLocacao[locacao.status]}`}>
              {rotuloStatusLocacao[locacao.status]}
            </span>
          </dd>
          <dt className="col-sm-4">Cliente</dt>
          <dd className="col-sm-8">
            {cliente.nome} (CPF {cliente.cpf})
          </dd>
          <dt className="col-sm-4">Veículo</dt>
          <dd className="col-sm-8">{dados.descricaoDoVeiculo}</dd>
          <dt className="col-sm-4">Categoria</dt>
          <dd className="col-sm-8">
            {dados.categoria
              ? `${dados.categoria.nome} (${formatarMoeda(dados.categoria.valorLocacao)} por diária)`
              : "-"}
          </dd>
          <dt className="col-sm-4">Retirada</dt>
          <dd className="col-sm-8">
            {formatarDataHora(locacao.dataRetirada)} — {locacao.kmRetirada.toLocaleString("pt-BR")} km
          </dd>
          <dt className="col-sm-4">Devolução prevista</dt>
          <dd className="col-sm-8">{formatarDataHora(locacao.dataDevolucaoPrevista)}</dd>
          <dt className="col-sm-4">Devolução real</dt>
          <dd className="col-sm-8">
            {locacao.dataDevolucaoReal
              ? `${formatarDataHora(locacao.dataDevolucaoReal)} — ${(locacao.kmDevolucao ?? 0).toLocaleString("pt-BR")} km`
              : "Ainda não devolvido"}
          </dd>
          <dt className="col-sm-4">
            {locacao.status === "FINALIZADA" ? "Valor total" : "Valor previsto"}
          </dt>
          <dd className="col-sm-8">{formatarMoeda(locacao.valorTotal)}</dd>
        </dl>
      </Card>

      <Card title="Contrato">
        {contrato ? (
          <dl className="row mb-0">
            <dt className="col-sm-4">Número</dt>
            <dd className="col-sm-8">{contrato.numero}</dd>
            <dt className="col-sm-4">Emissão</dt>
            <dd className="col-sm-8">{formatarData(contrato.dataEmissao)}</dd>
            <dt className="col-sm-4">Termos</dt>
            <dd className="col-sm-8">{contrato.termos}</dd>
          </dl>
        ) : (
          <p className="text-muted mb-0">Esta locação não possui contrato.</p>
        )}
      </Card>

      <Card title="Vistorias">
        <Table<Vistoria> columns={colunasVistoria} data={vistorias} emptyMessage="Nenhuma vistoria." />
      </Card>

      <Card title="Pagamentos">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span>
            Pago: <strong>{formatarMoeda(totalPago)}</strong> — Saldo:{" "}
            <strong>{formatarMoeda(saldo)}</strong>
          </span>
          {locacao.status !== "CANCELADA" && (
            <Button
              label={mostrarFormPagamento ? "Fechar formulário" : "Registrar pagamento"}
              variant="success"
              onClick={() => setMostrarFormPagamento(!mostrarFormPagamento)}
            />
          )}
        </div>

        {mostrarFormPagamento && (
          <form
            className="border rounded p-3 mb-3"
            onSubmit={(e) => {
              e.preventDefault();
              void salvarPagamento();
            }}
          >
            <div className="row">
              <div className="col-md-3">
                <Input
                  label="Data e hora"
                  name="data"
                  type="datetime-local"
                  value={pagamento.data}
                  onChange={handlePagamento}
                  error={errosPagamento.data}
                />
              </div>
              <div className="col-md-3">
                <Input
                  label="Valor (R$)"
                  name="valor"
                  type="number"
                  min={0}
                  step="0.01"
                  value={pagamento.valor}
                  onChange={handlePagamento}
                  error={errosPagamento.valor}
                />
              </div>
              <div className="col-md-3">
                <Select
                  label="Forma de pagamento"
                  name="forma"
                  value={pagamento.forma}
                  options={opcoesForma}
                  onChange={handlePagamento}
                />
              </div>
              <div className="col-md-3">
                <Select
                  label="Status"
                  name="status"
                  value={pagamento.status}
                  options={opcoesStatusPagamento}
                  onChange={handlePagamento}
                />
              </div>
            </div>
            <Button label="Salvar pagamento" type="submit" variant="success" />
          </form>
        )}

        <Table<Pagamento>
          columns={colunasPagamento}
          data={pagamentos}
          emptyMessage="Nenhum pagamento registrado."
        />
      </Card>

      <Card title="Nota fiscal">
        {notaFiscal ? (
          <dl className="row mb-0">
            <dt className="col-sm-4">Número</dt>
            <dd className="col-sm-8">
              {notaFiscal.numero} (série {notaFiscal.serie})
            </dd>
            <dt className="col-sm-4">Emissão</dt>
            <dd className="col-sm-8">{formatarData(notaFiscal.dataEmissao)}</dd>
            <dt className="col-sm-4">Valor</dt>
            <dd className="col-sm-8">{formatarMoeda(notaFiscal.valor)}</dd>
          </dl>
        ) : locacao.status === "FINALIZADA" ? (
          <>
            <p>Esta locação foi finalizada e ainda não tem nota fiscal.</p>
            <Button
              label="Emitir nota fiscal"
              variant="success"
              onClick={() => {
                void emitirNotaFiscal();
              }}
            />
          </>
        ) : (
          <p className="text-muted mb-0">
            A nota fiscal só pode ser emitida depois que a locação for finalizada (RN05).
          </p>
        )}
      </Card>
    </>
  );
}
