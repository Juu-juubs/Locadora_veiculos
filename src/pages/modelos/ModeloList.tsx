import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Modal } from "../../components/Modal";
import { Table, type Column } from "../../components/Table";
import type { Categoria } from "../../models/Categoria";
import type { Marca } from "../../models/Marca";
import type { Modelo } from "../../models/Modelo";
import { categoriaService } from "../../service/categoriaService";
import { marcaService } from "../../service/marcaService";
import { modeloService } from "../../service/modeloService";
import { veiculoService } from "../../service/veiculoService";

export function ModeloList() {
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as { mensagem?: Mensagem } | null;

  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [mensagem, setMensagem] = useState<Mensagem | null>(estado?.mensagem ?? null);
  const [modeloParaExcluir, setModeloParaExcluir] = useState<Modelo | null>(null);

  useEffect(() => {
    const carregar = async (): Promise<void> => {
      try {
        setModelos(await modeloService.listar());
        setMarcas(await marcaService.listar());
        setCategorias(await categoriaService.listar());
      } catch {
        setMensagem({
          tipo: "danger",
          texto: "Não foi possível carregar os modelos. Verifique se a API está rodando.",
        });
      }
    };
    void carregar();
  }, []);

  // O modelo só guarda os ids; aqui buscamos o nome da marca e da categoria
  const colunas: Column<Modelo>[] = [
    { header: "Nome", render: (modelo) => modelo.nome },
    { header: "Ano", render: (modelo) => modelo.ano },
    {
      header: "Marca",
      render: (modelo) => marcas.find((m) => m.id === modelo.marcaId)?.nome ?? "-",
    },
    {
      header: "Categoria",
      render: (modelo) => categorias.find((c) => c.id === modelo.categoriaId)?.nome ?? "-",
    },
  ];

  const confirmarExclusao = async (): Promise<void> => {
    const modelo = modeloParaExcluir;
    if (modelo === null || modelo.id === undefined) {
      return;
    }
    const id = modelo.id;
    setModeloParaExcluir(null);

    try {
      // RN06: modelo com veículos vinculados não pode ser excluído
      const veiculos = await veiculoService.listarPorModelo(id);
      if (veiculos.length > 0) {
        setMensagem({
          tipo: "warning",
          texto: `Não é possível excluir o modelo "${modelo.nome}": existem ${veiculos.length} veículo(s) vinculado(s) a ele.`,
        });
        return;
      }

      await modeloService.excluir(id);
      setModelos((atuais) => atuais.filter((m) => m.id !== id));
      setMensagem({ tipo: "success", texto: `Modelo "${modelo.nome}" excluído com sucesso.` });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao excluir o modelo." });
    }
  };

  return (
    <>
      <Card title="Modelos">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="text-muted">{modelos.length} modelo(s) cadastrado(s)</span>
          <Button label="Novo modelo" variant="success" onClick={() => navigate("/modelos/novo")} />
        </div>

        {mensagem && (
          <Alert type={mensagem.tipo} message={mensagem.texto} onClose={() => setMensagem(null)} />
        )}

        <Table<Modelo>
          columns={colunas}
          data={modelos}
          onEdit={(modelo) => navigate(`/modelos/${modelo.id}`)}
          onDelete={(modelo) => setModeloParaExcluir(modelo)}
        />
      </Card>

      <Modal
        show={modeloParaExcluir !== null}
        title="Confirmar exclusão"
        onClose={() => setModeloParaExcluir(null)}
        onConfirm={() => {
          void confirmarExclusao();
        }}
        confirmLabel="Excluir"
      >
        Deseja realmente excluir o modelo <strong>{modeloParaExcluir?.nome}</strong>?
      </Modal>
    </>
  );
}
