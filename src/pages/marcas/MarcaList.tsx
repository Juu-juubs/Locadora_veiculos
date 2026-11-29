import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Modal } from "../../components/Modal";
import { Table, type Column } from "../../components/Table";
import type { Marca } from "../../models/Marca";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";

const colunas: Column<Marca>[] = [{ header: "Nome", render: (marca) => marca.nome }];

export function MarcaList() {
  const navigate = useNavigate();
  const location = useLocation();
  // Mensagem enviada pelo formulário após salvar (se houver)
  const estado = location.state as { mensagem?: Mensagem } | null;

  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [mensagem, setMensagem] = useState<Mensagem | null>(estado?.mensagem ?? null);
  const [marcaParaExcluir, setMarcaParaExcluir] = useState<Marca | null>(null);

  useEffect(() => {
    marcaService
      .listar()
      .then(setMarcas)
      .catch(() =>
        setMensagem({
          tipo: "danger",
          texto: "Não foi possível carregar as marcas. Verifique se a API está rodando.",
        })
      );
  }, []);

  const confirmarExclusao = async (): Promise<void> => {
    const marca = marcaParaExcluir;
    if (marca === null || marca.id === undefined) {
      return;
    }
    const id = marca.id;
    setMarcaParaExcluir(null);

    try {
      // RN06: não excluir registro que possui dependentes
      const modelos = await modeloService.listarPorMarca(id);
      if (modelos.length > 0) {
        setMensagem({
          tipo: "warning",
          texto: `Não é possível excluir a marca "${marca.nome}": existem ${modelos.length} modelo(s) vinculado(s) a ela.`,
        });
        return;
      }

      await marcaService.excluir(id);
      setMarcas((atuais) => atuais.filter((m) => m.id !== id));
      setMensagem({ tipo: "success", texto: `Marca "${marca.nome}" excluída com sucesso.` });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao excluir a marca." });
    }
  };

  return (
    <>
      <Card title="Marcas">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="text-muted">{marcas.length} marca(s) cadastrada(s)</span>
          <Button label="Nova marca" variant="success" onClick={() => navigate("/marcas/novo")} />
        </div>

        {mensagem && (
          <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
        )}

        <Table<Marca>
          columns={colunas}
          data={marcas}
          onEdit={(marca) => navigate(`/marcas/${marca.id}`)}
          onDelete={(marca) => setMarcaParaExcluir(marca)}
        />
      </Card>

      <Modal
        show={marcaParaExcluir !== null}
        title="Confirmar exclusão"
        onClose={() => setMarcaParaExcluir(null)}
        onConfirm={() => {
          void confirmarExclusao();
        }}
        confirmLabel="Excluir"
      >
        Deseja realmente excluir a marca <strong>{marcaParaExcluir?.nome}</strong>?
      </Modal>
    </>
  );
}
