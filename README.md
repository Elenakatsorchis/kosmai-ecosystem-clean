# Sistema do Ecossistema de Conhecimento KOSMAI

MVP para cadastro, curadoria e gestão dos integrantes do Ecossistema de Conhecimento KOSMAI.

Esta versão está preparada para:

- teste local sem dados fictícios;
- cadastro real pelo formulário público;
- painel admin protegido por senha;
- uso com Supabase em produção;
- deploy na Vercel com formulário público e admin em endereços separados.

O painel admin começa vazio. O seed cria apenas dados estruturais: trilhas KOSMAI, públicos, formatos, áreas de atuação, setores, pipeline e motivos de descarte.

## O que você consegue testar

- Abrir o formulário público.
- Preencher um cadastro real ou de teste.
- Informar setores com experiência comprovada em aplicação de IA.
- Ver o cadastro aparecer no painel admin.
- Filtrar parceiros por setor.
- Validar setores, trilhas, públicos e formatos declarados.
- Editar status, fit KOSMAI, prioridade, avaliação e observações internas.
- Exportar CSV de parceiros, trilhas, setores, públicos, formatos e avaliações.

## Rodar localmente

Na pasta do projeto:

```bash
npm install
```

Crie um arquivo chamado `.env.local` na raiz do projeto:

```env
KOSMAI_DATA_MODE=local
KOSMAI_APP_SURFACE=all
ADMIN_PASSWORD=kosmai-teste
ADMIN_SESSION_SECRET=kosmai-local-2026
```

Depois rode:

```bash
npm run dev
```

Formulário público:

```text
http://localhost:3000
```

Painel admin:

```text
http://localhost:3000/admin
```

Use no login do admin a senha definida em `ADMIN_PASSWORD`.

Se a porta 3000 estiver ocupada, o Next.js pode abrir em outra porta, como `http://localhost:3001`.

## Onde ficam os dados no modo local

O primeiro envio do formulário cria automaticamente:

```text
data/local-db.json
```

Esse arquivo guarda os cadastros locais e não deve ser enviado ao GitHub.

Uploads locais de foto/logotipo ficam em:

```text
public/uploads/local
```

Para zerar o teste local e deixar o admin vazio novamente, feche o servidor local e apague:

```text
data/local-db.json
```

## Configurar Supabase

Use Supabase para produção ou para testar com banco em nuvem.

1. Crie um projeto no Supabase.
2. Abra o SQL Editor.
3. Execute o conteúdo de `supabase/schema.sql`.
4. Depois execute o conteúdo de `supabase/seed.sql`.

O `schema.sql` cria as tabelas, índices, triggers e o bucket público `partner-assets`.

O `seed.sql` cria apenas dados estruturais:

- trilhas KOSMAI;
- públicos;
- formatos;
- áreas de atuação;
- setores;
- status de pipeline;
- motivos de descarte.

Ele não cria parceiros fictícios.

## Variáveis de ambiente

Para produção com Supabase:

```env
KOSMAI_DATA_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
ADMIN_PASSWORD=defina-uma-senha
ADMIN_SESSION_SECRET=defina-um-token-aleatorio
```

A `SUPABASE_SERVICE_ROLE_KEY` é sensível. Não publique essa chave em páginas, prints ou repositórios públicos.

## Deploy na Vercel com dois endereços

A separação entre formulário e admin é feita pela variável:

```env
KOSMAI_APP_SURFACE
```

Valores possíveis:

- `all`: modo local, formulário e admin no mesmo endereço.
- `form`: deploy público do formulário.
- `admin`: deploy interno do painel administrativo.

### Deploy 1: formulário público

Crie um projeto na Vercel apontando para este mesmo repositório/pasta.

Configure as variáveis:

```env
KOSMAI_DATA_MODE=supabase
KOSMAI_APP_SURFACE=form
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
ADMIN_PASSWORD=defina-uma-senha
ADMIN_SESSION_SECRET=defina-um-token-aleatorio
```

Endereço provisório:

```text
https://kosmai-ecosystem-form.vercel.app
```

Depois você pode conectar o domínio:

```text
https://ecossistema.kosmai.com.br
```

Neste deploy, rotas de admin ficam ocultas.

### Deploy 2: painel admin

Crie outro projeto na Vercel usando o mesmo repositório/pasta.

Configure as variáveis:

```env
KOSMAI_DATA_MODE=supabase
KOSMAI_APP_SURFACE=admin
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
ADMIN_PASSWORD=senha-para-elena-e-armando
ADMIN_SESSION_SECRET=outro-token-aleatorio
```

Endereço provisório:

```text
https://kosmai-ecosystem-admin.vercel.app
```

Depois você pode conectar o domínio:

```text
https://admin-ecossistema.kosmai.com.br
```

Neste deploy, o endereço raiz redireciona para `/admin`. O painel continua protegido por senha.

## Atualizar o seed estrutural

Se as trilhas forem alteradas em `lib/ecosystemData.js`, gere novamente o seed:

```bash
npm run generate:seed
```

Depois execute novamente `supabase/seed.sql` no Supabase.

## Rotas principais

- `/` formulário público
- `/admin` dashboard interno
- `/admin/partners/[id]` detalhe do parceiro
- `/api/export/partners`
- `/api/export/tracks`
- `/api/export/sectors`
- `/api/export/audiences`
- `/api/export/formats`
- `/api/export/reviews`

## Observação importante

Esta versão é um MVP operacional. Ela usa proteção simples por senha administrativa. Para produção mais robusta, recomenda-se evoluir depois para Supabase Auth com usuários internos da KOSMAI e regras de acesso mais completas.
