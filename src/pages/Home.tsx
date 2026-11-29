import { Link } from "react-router-dom";

interface Atalho {
  to: string;
  titulo: string;
  descricao: string;
  icone: string;
}

const atalhos: Atalho[] = [
  { to: "/marcas", titulo: "Marcas", descricao: "Fabricantes dos veículos", icone: "bi-tags" },
  { to: "/categorias", titulo: "Categorias", descricao: "Define o valor da diária", icone: "bi-collection" },
  { to: "/modelos", titulo: "Modelos", descricao: "Modelos por marca e categoria", icone: "bi-car-front" },
  { to: "/veiculos", titulo: "Veículos", descricao: "Frota e disponibilidade", icone: "bi-truck" },
  { to: "/manutencoes", titulo: "Manutenções", descricao: "Histórico por veículo", icone: "bi-tools" },
  { to: "/clientes", titulo: "Clientes", descricao: "Dados pessoais e CNH", icone: "bi-people" },
  { to: "/locacoes", titulo: "Locações", descricao: "Retirada, devolução e pagamentos", icone: "bi-key" },
];

export function Home() {
  return (
    <>
      <h1 className="mb-4">Locadora de Veículos</h1>
      <div className="row g-3">
        {atalhos.map((atalho) => (
          <div className="col-12 col-md-6 col-lg-4" key={atalho.to}>
            <Link to={atalho.to} className="text-decoration-none">
              <div className="card h-100 shadow-sm">
                <div className="card-body">
                  <h5 className="card-title">
                    <i className={`bi ${atalho.icone} me-2`} />
                    {atalho.titulo}
                  </h5>
                  <p className="card-text text-muted mb-0">{atalho.descricao}</p>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </>
  );
}
