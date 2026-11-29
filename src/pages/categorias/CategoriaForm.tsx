import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { categoriaInicial, type Categoria } from "../../models/Categoria";
import { categoriaService } from "../../service/categoriaService";

export function CategoriaForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [categoria, setCategoria] = useState<Categoria>(categoriaInicial);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    if (id === undefined) {
      return;
    }
    categoriaService
      .buscarPorId(id)
      .then(setCategoria)
      .catch(() => setMensagem({ tipo: "danger", texto: "Categoria não encontrada." }));
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setCategoria({ ...categoria, [name]: name === "valorLocacao" ? Number(value) : value });
    setErros({ ...erros, [name]: "" });
  };

  const validar = (): Record<string, string> => {
    const novosErros: Record<string, string> = {};
    if (categoria.nome.trim() === "") {
      novosErros.nome = "O nome é obrigatório.";
    }
    if (!(categoria.valorLocacao > 0)) {
      novosErros.valorLocacao = "Informe um valor de diária maior que zero.";
    }
    return novosErros;
  };

  const salvar = async (): Promise<void> => {
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    const nome = categoria.nome.trim();
    try {
      const existentes = await categoriaService.listar();
      const repetida = existentes.some(
        (c) => c.nome.toLowerCase() === nome.toLowerCase() && c.id !== id
      );
      if (repetida) {
        setErros({ nome: "Já existe uma categoria com esse nome." });
        return;
      }

      const dados: Categoria = { ...categoria, nome };
      if (id === undefined) {
        await categoriaService.criar(dados);
      } else {
        await categoriaService.atualizar(id, dados);
      }

      const sucesso: Mensagem = {
        tipo: "success",
        texto: `Categoria "${nome}" ${id === undefined ? "cadastrada" : "atualizada"} com sucesso.`,
      };
      navigate("/categorias", { state: { mensagem: sucesso } });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao salvar a categoria." });
    }
  };

  return (
    <Card title={id === undefined ? "Nova categoria" : "Editar categoria"}>
      {mensagem && (
        <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void salvar();
        }}
      >
        <Input
          label="Nome"
          name="nome"
          value={categoria.nome}
          onChange={handleChange}
          placeholder="Ex.: Econômico"
          error={erros.nome}
        />
        <Input
          label="Valor da diária (R$)"
          name="valorLocacao"
          type="number"
          min={0}
          step="0.01"
          value={categoria.valorLocacao}
          onChange={handleChange}
          error={erros.valorLocacao}
        />
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/categorias")} />
        </div>
      </form>
    </Card>
  );
}
