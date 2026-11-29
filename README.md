# Locadora de Veículos

**Aluno(a):** Júlia Barbosa de Oliveira

Sistema web para gerenciar uma locadora de veículos: frota, clientes e todo o ciclo de uma locação, da retirada à devolução, com contrato, vistorias, pagamentos e nota fiscal. Projeto da atividade de laboratório N2.

## Tecnologias

- React 19 com TypeScript (sem `any`)
- Vite
- React Router
- Bootstrap e Bootstrap Icons
- Axios
- JSON Server (API REST simulada a partir do `db.json`)

## Como executar

Pré-requisito: Node.js 20.19 ou superior.

```bash
npm install
npm run server   # API em http://localhost:3001 (deixe este terminal aberto)
npm run dev      # aplicação em http://localhost:5173 (em outro terminal)
```

## Estrutura do projeto

```
locadora-veiculos/
├── db.json                # dados de exemplo (uma coleção por entidade do MER)
└── src/
    ├── components/        # Button, Input, Select, TextArea, Table<T>, Modal, Alert, Navbar, Card
    ├── models/            # uma interface por entidade, valores iniciais e funções auxiliares
    ├── pages/             # telas: Home, marcas, categorias, modelos, veiculos, manutencoes, clientes, locacoes
    ├── service/           # comunicação com a API (api.ts, crudService.ts e um serviço por entidade)
    ├── App.tsx            # rotas
    └── main.tsx
```

As páginas usam apenas os componentes de `components/` (nunca `<button>`, `<input>` ou `<select>` direto) e só acessam a API por meio dos serviços de `service/`.

## Funcionalidades

| Código | Funcionalidade | Onde |
|   ---  |      ---       |  --- |
| RF01 a RF03 | Marcas, categorias (com valor da diária) e modelos (selects de marca e categoria) | `pages/marcas`, `pages/categorias`, `pages/modelos` |
| RF04 | Veículos, com placa e chassi únicos | `pages/veiculos` |
| RF05 | Manutenções e histórico por veículo | `pages/manutencoes` |
| RF06 | Clientes, com CPF e CNH únicos | `pages/clientes` |
| RF07 a RF10 | Registrar locação, calcular o valor previsto, gerar o contrato e a vistoria de retirada | `pages/locacoes/LocacaoForm.tsx` |
| RF11 | Devolução: vistoria de devolução, valor total recalculado e km do veículo atualizado | `pages/locacoes/DevolucaoForm.tsx` |
| RF12, RF13 | Pagamentos (mais de um por locação) e nota fiscal | `pages/locacoes/LocacaoDetalhe.tsx` |
| RF14 | Lista de locações com filtro por status e por cliente | `pages/locacoes/LocacaoList.tsx` |
| RF15 | Detalhes da locação: cliente, veículo, contrato, vistorias, pagamentos e nota fiscal | `pages/locacoes/LocacaoDetalhe.tsx` |
| RF16 | Situação do veículo (disponível, locado ou em manutenção) na listagem | `pages/veiculos/VeiculoList.tsx` |

### Regras de negócio

- **RN01:** veículo com locação em aberto não pode ser locado de novo (aparece só na lista de disponíveis e é conferido na API ao salvar).
- **RN02:** a devolução prevista deve ser posterior à retirada.
- **RN03:** não é permitido registrar locação para cliente com CNH vencida.
- **RN04:** o km de devolução não pode ser menor que o km de retirada.
- **RN05:** a nota fiscal só é emitida para locação finalizada, e só uma por locação.
- **RN06:** registro com dependentes não pode ser excluído; o sistema exibe uma mensagem.

### Decisões do projeto

- **Veículo em manutenção:** o MER não tem um campo de situação na manutenção. Por isso, um veículo é considerado "em manutenção" quando possui uma manutenção com data de hoje ou futura.
- **Valor da locação:** número de diárias (qualquer fração de dia conta como uma diária) vezes o valor da diária da categoria do veículo. Na devolução o valor é recalculado com a data real.
- **Contrato e nota fiscal:** os números são gerados a partir do instante da emissão (`CT-...` e `NF-...`).

## Prints das telas

![Home](docs/home.png)
![Lista de veículos](docs/veiculos.png)
![Nova locação](docs/nova-locacao.png)
![Detalhes da locação](docs/detalhes-locacao.png)

**𓆉𓆝 𓆟 𓆞 𓆝 𓆟𓇼         ☆.𓋼𓍊 𓆏 𓍊𓋼𓍊.☆        𓅰 𓅬 𓅭 𓅮 𓅯         °❀⋆.ೃ࿔:･°❀⋆.ೃ࿔:･**