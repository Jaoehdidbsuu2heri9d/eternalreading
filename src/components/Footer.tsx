import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";
import { SecretDiscovery } from "@/components/SecretDiscovery";
import { useGlobalEventTheme } from "@/hooks/useGlobalEventTheme";

const columns = [
  {
    title: "Comunidade",
    links: [
      { label: "Sobre a Eternal", to: "/termos", hash: "sobre" },
      { label: "Scans parceiras", to: "/scans" },
      { label: "Seja parceiro", to: "/seja-parceiro" },
      { label: "Regras da comunidade", to: "/termos", hash: "conduta" },
    ],
  },
  {
    title: "Informações",
    links: [
      { label: "Termos de Uso", to: "/termos" },
      { label: "Aviso de Privacidade", to: "/privacidade" },
      { label: "Direitos autorais", to: "/termos", hash: "direitos" },
      { label: "Contato", to: "/termos", hash: "contato" },
    ],
  },
] as const;

/** Rodapé do site. */
export function Footer() {
  const { data: theme } = useGlobalEventTheme();
  const brandName = theme?.brand_name?.trim() || "Eternal Reading";
  const brandTagline = theme?.brand_tagline?.trim();
  return (
    <footer className="mt-12 w-full min-w-0 border-t border-border bg-surface/50 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:mt-16 xl:pb-0">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-4 py-7 sm:grid-cols-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="col-span-full min-w-0 space-y-3 lg:col-span-1">
          <Logo to="/inicio" />
          <p className="max-w-sm break-words text-sm text-muted-foreground">
            {brandTagline || "Comunidade de leitura, descobertas e novas histórias. Publicamos apenas obras próprias ou autorizadas por scans parceiras."}
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h4 className="mb-3 text-sm font-semibold text-foreground">{col.title}</h4>
            <ul className="text-sm text-muted-foreground">
              {col.links.map(({label,...destination}) => (
                <li key={label}><Link {...destination} className="inline-flex min-h-9 items-center hover:text-foreground">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div className="col-span-full sm:col-span-1">
          <h4 className="mb-3 text-sm font-semibold text-foreground">Minha conta</h4>
          <ul className="mb-3 grid grid-cols-2 gap-x-2 text-sm text-muted-foreground sm:grid-cols-1">
            <li><Link to="/personalizar" className="inline-flex min-h-9 items-center hover:text-foreground">Personalizar</Link></li>
            <li><Link to="/planos" className="inline-flex min-h-9 items-center hover:text-foreground">Planos Eternal</Link></li>
            <li><Link to="/assinatura" className="inline-flex min-h-9 items-center hover:text-foreground">Minha assinatura</Link></li>
            <li><Link to="/instalar" className="inline-flex min-h-9 items-center hover:text-foreground">Instalar aplicativo</Link></li>
            <li><Link to="/configuracoes" className="inline-flex min-h-9 items-center hover:text-foreground">Configurações</Link></li>
          </ul>
          <p className="text-sm text-muted-foreground">
            Planos Eternal e Eternal Sunshine com personalizações exclusivas.
          </p>
        </div>
      </div>
      <div className="border-t border-border px-4 py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {brandName}. Todo o conteúdo pertence aos seus respectivos autores. <SecretDiscovery kind="hidden_area" />
      </div>
    </footer>
  );
}
