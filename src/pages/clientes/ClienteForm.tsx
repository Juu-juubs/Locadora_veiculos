import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, type Mensagem } from "../../components/Alert";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { Input } from "../../components/Input";
import {
  clienteInicial,
  cpfValido,
  emailValido,
  formatarCpf,
  type Cliente,
} from "../../models/Cliente";
import { somenteDigitos } from "../../models/formatadores";
import { clienteService } from "../../service/clienteService";

export function ClienteForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [cliente, setCliente] = useState<Cliente>(clienteInicial);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    if (id === undefined) {
      return;
    }
    clienteService
      .buscarPorId(id)
      .then(setCliente)
      .catch(() => setMensagem({ tipo: "danger", texto: "Cliente não encontrado." }));
  }, [id]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setCliente({ ...cliente, [e.target.name]: e.target.value });
    setErros({ ...erros, [e.target.name]: "" });
  };

  const validarCampos = (): Record<string, string> => {
    const novosErros: Record<string, string> = {};
    if (cliente.nome.trim() === "") {
      novosErros.nome = "O nome é obrigatório.";
    }
    if (!cpfValido(cliente.cpf)) {
      novosErros.cpf = "CPF inválido.";
    }
    if (somenteDigitos(cliente.cnh).length !== 11) {
      novosErros.cnh = "A CNH deve ter 11 dígitos.";
    }
    if (cliente.validadeCnh === "") {
      novosErros.validadeCnh = "Informe a validade da CNH.";
    }
    if (somenteDigitos(cliente.telefone).length < 10) {
      novosErros.telefone = "Informe o telefone com DDD.";
    }
    if (!emailValido(cliente.email.trim())) {
      novosErros.email = "E-mail inválido.";
    }
    if (cliente.endereco.trim() === "") {
      novosErros.endereco = "O endereço é obrigatório.";
    }
    return novosErros;
  };

  const salvar = async (): Promise<void> => {
    const novosErros = validarCampos();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      return;
    }

    // Padroniza CPF (000.000.000-00) e CNH (só números) antes de comparar e gravar
    const dados: Cliente = {
      ...cliente,
      nome: cliente.nome.trim(),
      cpf: formatarCpf(cliente.cpf),
      cnh: somenteDigitos(cliente.cnh),
      email: cliente.email.trim(),
      telefone: cliente.telefone.trim(),
      endereco: cliente.endereco.trim(),
    };

    try {
      // RF06: CPF e CNH não podem se repetir
      const comMesmoCpf = await clienteService.buscarPorCpf(dados.cpf);
      const comMesmaCnh = await clienteService.buscarPorCnh(dados.cnh);
      const errosUnicos: Record<string, string> = {};
      if (comMesmoCpf !== undefined && comMesmoCpf.id !== id) {
        errosUnicos.cpf = "Já existe um cliente com esse CPF.";
      }
      if (comMesmaCnh !== undefined && comMesmaCnh.id !== id) {
        errosUnicos.cnh = "Já existe um cliente com essa CNH.";
      }
      if (Object.keys(errosUnicos).length > 0) {
        setErros(errosUnicos);
        return;
      }

      if (id === undefined) {
        await clienteService.criar(dados);
      } else {
        await clienteService.atualizar(id, dados);
      }
      const sucesso: Mensagem = {
        tipo: "success",
        texto: `Cliente "${dados.nome}" ${id === undefined ? "cadastrado" : "atualizado"} com sucesso.`,
      };
      navigate("/clientes", { state: { mensagem: sucesso } });
    } catch {
      setMensagem({ tipo: "danger", texto: "Erro ao salvar o cliente." });
    }
  };

  return (
    <Card title={id === undefined ? "Novo cliente" : "Editar cliente"}>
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
              label="Nome completo"
              name="nome"
              value={cliente.nome}
              onChange={handleChange}
              error={erros.nome}
            />
          </div>
          <div className="col-md-4">
            <Input
              label="CPF"
              name="cpf"
              value={cliente.cpf}
              onChange={handleChange}
              placeholder="000.000.000-00"
              error={erros.cpf}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="CNH"
              name="cnh"
              value={cliente.cnh}
              onChange={handleChange}
              placeholder="11 dígitos"
              error={erros.cnh}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Validade da CNH"
              name="validadeCnh"
              type="date"
              value={cliente.validadeCnh}
              onChange={handleChange}
              error={erros.validadeCnh}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="Telefone"
              name="telefone"
              type="tel"
              value={cliente.telefone}
              onChange={handleChange}
              placeholder="(00) 00000-0000"
              error={erros.telefone}
            />
          </div>
          <div className="col-md-6">
            <Input
              label="E-mail"
              name="email"
              type="email"
              value={cliente.email}
              onChange={handleChange}
              error={erros.email}
            />
          </div>
        </div>
        <Input
          label="Endereço"
          name="endereco"
          value={cliente.endereco}
          onChange={handleChange}
          error={erros.endereco}
        />
        <div className="d-flex gap-2">
          <Button label="Salvar" type="submit" variant="success" />
          <Button label="Cancelar" variant="secondary" onClick={() => navigate("/clientes")} />
        </div>
      </form>
    </Card>
  );
}
