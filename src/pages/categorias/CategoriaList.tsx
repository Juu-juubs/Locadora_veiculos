import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Modal } from "../../components/Modal";
import { Table, type Column } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import { formatarMoeda } from "../../models/formatadores";
import { categoriaService } from "../../service/categoriaService";
import { modeloService } from "../../service/modeloService";

const colunas: Column<Categoria>[] = [
  { header: "Nome", render: (categoria) => categoria.nome },
  { header: "Valor da diária", render: (categoria) => formatarMoeda(categoria.valorLocacao) },
];

export function CategoriaList() {
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as { mensagem?: Mensagem } | null;

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [mensagem, setMensagem] = useState<Mensagem | null>(estado?.mensagem ?? null);
  const [categoriaParaExcluir, setCategoriaParaExcluir] = useState<Categoria | null>(null);

  useEffect(() => {
    categoriaService
      .listar()
      .then(setCategorias)
      .catch(() =>
        setMensagem({
          tipo: "danger",
          texto: "Não foi possível carregar as categorias. Verifique se a API está rodando.",
        })
      );
  }, []);

  const confirmarExclusao = async (): Promise<void> => {
    const categoria = categoriaParaExcluir;
    if (categoria === null || categoria.id === undefined) {
      return;
    }
    const id = categoria.id;
    setCategoriaParaExcluir(null);

    try {
      // RN06: categoria com modelos vinculados não pode ser excluída
      const modelos = await modeloService.listarPorCategoria(id);
      if (modelos.length > 0) {
        setMensagem({
          tipo: "warning",
          texto: `Não é possível excluir a categoria "${categoria.nome}": existem ${modelos.length} modelo(s) vinculado(s) a ela.`,
        });
        return;
      }

      await categoriaService.excluir(id);
      setCategorias((atuais) => atuais.filter((c) => c.id !== id));
      setMensagem({ tipo: "success", texto: `Categoria "${categoria.nome}" excluída com sucesso.` });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao excluir a categoria." });
    }
  };

  return (
    <>
      <Card title="Categorias">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="text-muted">{categorias.length} categoria(s) cadastrada(s)</span>
          <Button
            label="Nova categoria"
            variant="success"
            onClick={() => navigate("/categorias/novo")}
          />
        </div>

        {mensagem && (
          <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
        )}

        <Table<Categoria>
          columns={colunas}
          data={categorias}
          onEdit={(categoria) => navigate(`/categorias/${categoria.id}`)}
          onDelete={(categoria) => setCategoriaParaExcluir(categoria)}
        />
      </Card>

      <Modal
        show={categoriaParaExcluir !== null}
        title="Confirmar exclusão"
        onClose={() => setCategoriaParaExcluir(null)}
        onConfirm={() => {
          void confirmarExclusao();
        }}
        confirmLabel="Excluir"
      >
        Deseja realmente excluir a categoria <strong>{categoriaParaExcluir?.nome}</strong>?
      </Modal>
    </>
  );
}
