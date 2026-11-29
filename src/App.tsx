import { useEffect, useState } from "react";
import { marcaService } from "./service/marcaService";
import { Alert } from "./components/Alert";
import { Button } from "./components/Button";
import { Card } from "./components/Card";
import { Input } from "./components/Input";
import { Modal } from "./components/Modal";
import { Navbar } from "./components/Navbar";
import { Select } from "./components/Select";
import { Table } from "./components/Table";
import type { Column } from "./components/Table";
import { TextArea } from "./components/TextArea";

interface Exemplo {
  id?: string;
  nome: string;
  cor: string;
}

const dados: Exemplo[] = [
  { id: "1", nome: "Gol", cor: "Prata" },
  { id: "2", nome: "Onix", cor: "Preto" },
];

const colunas: Column<Exemplo>[] = [
  { header: "Nome", render: (item) => item.nome },
  { header: "Cor", render: (item) => item.cor },
];

export default function App() {
  useEffect(() => {
    marcaService.listar().then((marcas) => console.log("Marcas da API:", marcas));
  }, []);
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState("");
  const [obs, setObs] = useState("");
  const [modalAberto, setModalAberto] = useState(false);

  return (
    <>
      <Navbar />
      <div className="container">
        <Alert type="success" message="Componentes carregados com sucesso!" />

        <Card title="Formulário de teste">
          <Input
            label="Nome"
            name="nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            error={nome === "" ? "O nome é obrigatório" : undefined}
          />
          <Select
            label="Cor"
            name="cor"
            value={cor}
            options={[
              { value: "Prata", label: "Prata" },
              { value: "Preto", label: "Preto" },
            ]}
            onChange={(e) => setCor(e.target.value)}
          />
          <TextArea label="Observações" name="obs" value={obs} onChange={(e) => setObs(e.target.value)} />
          <Button label="Abrir modal" variant="danger" onClick={() => setModalAberto(true)} />
        </Card>

        <Card title="Tabela de teste">
          <Table<Exemplo>
            columns={colunas}
            data={dados}
            onEdit={(item) => console.log("Editar", item)}
            onDelete={() => setModalAberto(true)}
          />
        </Card>

        <Modal
          show={modalAberto}
          title="Confirmar exclusão"
          onClose={() => setModalAberto(false)}
          onConfirm={() => setModalAberto(false)}
          confirmLabel="Excluir"
        >
          Deseja realmente excluir este registro?
        </Modal>
      </div>
    </>
  );
}