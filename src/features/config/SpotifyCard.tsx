import { useEffect, useState } from "react";
import { disconnect, getProfile, loadTokens, redirectUri, startLogin } from "../../lib/spotify";
import { Button, Callout, Card, CardHead, Disclosure, Field } from "../../ui";

/** Conexão com o Spotify: Client ID do app do usuário e login PKCE. */
export default function SpotifyCard({ clientId, onClientId }: { clientId: string; onClientId: (v: string) => void }) {
  const [connected, setConnected] = useState(() => !!loadTokens());
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const uri = redirectUri();

  useEffect(() => {
    if (!connected) return;
    getProfile()
      .then((p) => setName(p.display_name ?? p.id))
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [connected]);

  const validId = /^[0-9a-f]{32}$/i.test(clientId);

  return (
    <Card data-testid="spotify-card">
      <CardHead title="Spotify" aside={connected ? "Conectado" : "Opcional"} />
      {connected ? (
        <>
          <p>
            Conectado{name ? ` como ${name}` : ""}. Suas músicas aparecem em Mais, Música.
          </p>
          <Button
            variant="danger"
            onClick={() => {
              disconnect();
              setConnected(false);
              setName("");
            }}
          >
            Desconectar
          </Button>
        </>
      ) : (
        <>
          <p className="meta">Conecte para escolher músicas do seu Spotify e deixar o app tocar, pausar e repetir os versos no seu celular. Precisa de Spotify Premium.</p>
          <Field label="Client ID do seu app do Spotify" hint={clientId && !validId ? "O Client ID tem 32 letras e números." : undefined}>
            <input className="input" value={clientId} onChange={(e) => onClientId(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="32 letras e números" />
          </Field>
          <Button
            block
            icon="music"
            disabled={!validId || busy}
            onClick={() => {
              setBusy(true);
              setError("");
              startLogin(clientId).catch((e) => {
                setBusy(false);
                setError(e instanceof Error ? e.message : String(e));
              });
            }}
          >
            Conectar Spotify
          </Button>
          <Disclosure summary="Como criar o app no Spotify (uma vez)">
            <ol className="criteria">
              <li>
                Abra{" "}
                <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">
                  developer.spotify.com/dashboard
                </a>{" "}
                com a sua conta Premium e toque em Create app.
              </li>
              <li>Dê um nome, como English-Learn, e marque Web API.</li>
              <li>
                Em Redirect URIs, cole exatamente: <code className="code">{uri}</code>
              </li>
              <li>Salve, abra Settings e copie o Client ID para o campo acima.</li>
              <li>Se o Spotify recusar o login, adicione o seu e-mail em User Management.</li>
            </ol>
          </Disclosure>
        </>
      )}
      {error && <Callout tone="error" title="Não deu certo">{error}</Callout>}
    </Card>
  );
}
