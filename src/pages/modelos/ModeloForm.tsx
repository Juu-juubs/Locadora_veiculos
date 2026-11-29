import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { Select, type SelectOption } from "../../components/Select";
import type { Categoria } from "../../models/Categoria";
import type { Marca } from "../../models/Marca";
import { modeloInicial, type Modelo } from "../../models/Modelo";
import { categoriaService } from "../../service/categoriaService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";

export function ModeloForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [modelo, setModelo] = useState<Modelo>(modeloInicial);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    const carregar = async (): Promise<void> => {
      try {
        setMarcas(await marcaService.listar());
        setCategorias(await categoriaService.listar());
        if (id !== undefined) {
          setModelo(await modeloService.buscarPorId(id));
        }
      } catch {
        setMensagem({ tipo: "danger", texto: "Erro ao carregar os dados do formulário." });
      }
    };
    void carregar();
  }, [id]);

  // RF03: marca e categoria escolhidas em campos select
  const opcoesMarca: SelectOption[] = marcas.map((m) => ({ value: m.id ?? "", label: m.nome }));
  const opcoesCategoria: SelectOption[] = categorias.map((c) => ({
    value: c.id ?? "",
    label: c.nome,
  }));

  // Um único handler serve para input e select (usa o atributo name do campo)
  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>): void => {
    const { name, value } = e.target;
    setModelo({ ...modelo, [name]: name === "ano" ? Number(value) : value });
    setErros({ ...erros, [name]: "" });
  };

  const validar = (): Record<string, string> => {
    const novosErros: Record<string, string> = {};
    const anoMaximo = new Date().getFullYear() + 1;
    if (modelo.nome.trim() === "") {
      novosErros.nome = "O nome é obrigatório.";
    }
    if (!(modelo.ano >= 1980 && modelo.ano <= anoMaximo)) {
      novosErros.ano = `Informe um ano entre 1980 e ${anoMaximo}.`;
    }
    if (modelo.marcaId === "") {
      novosErros.marcaId = "Selecione a marca.";
    }
    if (modelo.categoriaId === "") {
      novosErros.categoriaId = "Selecione a categoria.";
    }
    return novosErros;
  };

  const salvar = async (): Promise<void> => {
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    const dados: Modelo = { ...modelo, nome: modelo.nome.trim() };
    try {
      if (id === undefined) {
        await modeloService.criar(dados);
      } else {
        await modeloService.atualizar(id, dados);
      }
      const sucesso: Mensagem = {
        tipo: "success",
        texto: `Modelo "${dados.nome}" ${id === undefined ? "cadastrado" : "atualizado"} com sucesso.`,
      };
      navigate("/modelos", { state: { mensagem: sucesso } });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao salvar o modelo." });
    }
  };

  return (
    <Card title={id === undefined ? "Novo modelo" : "Editar modelo"}>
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
          <div className="col-md-8">
            <Input
              label="Nome"
              name="nome"
              value={modelo.nome}
              onChange={handleChange}
              placeholder="Ex.: Gol"
              error={erros.nome}
            />
          </div>
          <div className="col-md-4">
            <Input
              label="Ano"
              name="ano"
              type="number"
              value={modelo.ano}
              onChange={handleChange}
              error={erros.ano}
            />
          </div>
          <div className="col-md-6">
            <Select
              label="Marca"
              name="marcaId"
              value={modelo.marcaId}
              options={opcoesMarca}
              onChange={handleChange}
              error={erros.marcaId}
            />
          </div>
          <div className="col-md-6">
            <Select
              label="Categoria"
              name="categoriaId"
              value={modelo.categoriaId}
              options={opcoesCategoria}
              onChange={handleChange}
              error={erros.categoriaId}
            />
          </div>
        </div>
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/modelos")} />
        </div>
      </form>
    </Card>
  );
}
