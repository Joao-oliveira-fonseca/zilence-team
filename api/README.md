# ZILENCE API

API independente em Node.js e Express, preparada para ser hospedada como um serviço separado no Render. Não é importada pelo frontend e não modifica a autenticação, as rotas ou os dados existentes do ZILENCE.

## Estrutura

```text
api/
  package.json
  bun.lock
  .env.example
  .gitignore
  README.md
  src/
    server.js
    database/
      connection.js
    routes/
      health.js
```

## Executar localmente

Use Node.js 22 ou superior e Bun para instalar as dependências.

```bash
cd api
bun install --frozen-lockfile
cp .env.example .env
bun run dev
```

O script de desenvolvimento executa Node.js com reinício automático. Para iniciar sem esse modo:

```bash
bun run start
```

Abra `http://localhost:3000/health`. Se mudar `PORT`, use a porta configurada.

### Variáveis

- `PORT`: porta local, padrão `3000`. No Render, respeita a porta fornecida pelo serviço.
- `MONGODB_URI`: connection string do Atlas. Pode permanecer vazia; o servidor abre e informa `not_configured`. Depois de definir ou alterar a variável, reinicie o servidor.
- `CORS_ORIGINS`: origens autorizadas separadas por vírgulas. Use endereços exatos, sem caminhos ou barra final. O exemplo inclui localhost e os endereços conhecidos do ZILENCE; ajuste para os domínios que realmente usa. Não há wildcard para previews.

Guarde a connection string somente no `.env` local ou nas variáveis de ambiente do serviço de hospedagem. Nunca cole credenciais no código ou no GitHub. O `.gitignore` da API ignora arquivos `.env`, mantendo apenas o exemplo sem credenciais.

## GET /health

A rota é pública e não retorna registros, nomes de banco, hosts, usuários, credenciais ou mensagens de erro do driver.

| Estado do MongoDB | HTTP | `status` da API | `database.status` |
| --- | --- | --- | --- |
| Não configurado | 200 | `ok` | `not_configured` |
| Conectado | 200 | `ok` | `connected` |
| Conectando | 503 | `degraded` | `connecting` |
| Falha | 503 | `degraded` | `error` |
| Desconectado | 503 | `degraded` | `disconnected` |

`ok` sem URI significa apenas que o servidor está disponível; confira também `database.connected`. A saúde do banco reflete o estado da conexão Mongoose, sem ler documentos ou executar migrações. Uma falha inicial de conexão não encerra a API; corrija a configuração e reinicie. O driver monitora a conexão após estabelecê-la.

O CORS aceita apenas as origens da lista. Requisições sem `Origin`, como verificações de saúde do Render e clientes de linha de comando, são permitidas. CORS não é autenticação e não torna esta rota pública privada. Não há endpoints de dados ou alteração de registros nesta etapa.

## Hospedagem separada no Render

Configure um Web Service para este repositório:

- Root Directory: `api`
- Build Command: `bun install --frozen-lockfile`
- Start Command: `bun run start`
- Health Check Path: `/health`
- Variáveis privadas: `MONGODB_URI` e `CORS_ORIGINS`; o Render fornece `PORT`.

Se a URI estiver preenchida mas a conexão falhar, `/health` responde 503. A rede do Atlas deve permitir o acesso do serviço hospedado e as credenciais devem pertencer a um usuário com o mínimo de permissões necessário. A implantação e a conexão real ao Atlas não são feitas automaticamente ao publicar o frontend no Lovable.