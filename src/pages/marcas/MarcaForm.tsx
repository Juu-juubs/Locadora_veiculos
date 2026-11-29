import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import { marcaInicial, type Marca } from "../../models/Marca";
import { marcaService } from "../../service/marcaService";

export function MarcaForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [marca, setMarca] = useState<Marca>(marcaInicial);
  const [erroNome, setErroNome] = useState("");
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  // Modo edição: carrega a marca da API
  useEffect(() => {
    if (id === undefined) {
      return;
    }
    marcaService
      .buscarPorId(id)
      .then(setMarca)
      .catch(() => setMensagem({ tipo: "danger", texto: "Marca não encontrada." }));
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setMarca({ ...marca, [e.target.name]: e.target.value });
    setErroNome("");
  };

  const salvar = async (): Promise<void> => {
    const nome = marca.nome.trim();
    if (nome === "") {
      setErroNome("O nome é obrigatório.");
      return;
    }

    try {
      const existentes = await marcaService.listar();
      const repetida = existentes.some(
        (m) => m.nome.toLowerCase() === nome.toLowerCase() && m.id !== id
      );
      if (repetida) {
        setErroNome("Já existe uma marca com esse nome.");
        return;
      }

      const dados: Marca = { ...marca, nome };
      if (id === undefined) {
        await marcaService.criar(dados);
      } else {
        await marcaService.atualizar(id, dados);
      }

      const sucesso: Mensagem = {
        tipo: "success",
        texto: `Marca "${nome}" ${id === undefined ? "cadastrada" : "atualizada"} com sucesso.`,
      };
      navigate("/marcas", { state: { mensagem: sucesso } });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao salvar a marca." });
    }
  };

  return (
    <Card title={id === undefined ? "Nova marca" : "Editar marca"}>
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
          value={marca.nome}
          onChange={handleChange}
          placeholder="Ex.: Volkswagen"
          error={erroNome}
        />
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/marcas")} />
        </div>
      </form>
    </Card>
  );
}
