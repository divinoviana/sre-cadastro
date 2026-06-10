# Cadastro de Formações e Informes — Equipe Técnica de Currículo (SRE)

Aplicação web para registrar os participantes (professores e demais profissionais)
das **formações** e **informes** conduzidos pela equipe técnica de currículo da
Superintendência Regional de Ensino.

A página de cadastro segue o modelo da tabela de assessoramento da SRE e traz dois
menus de habilidades da BNCC já prontos para seleção:

- **Ciências Humanas e Sociais Aplicadas** (EM13CHS101 a EM13CHS606) — 32 habilidades com códigos e descritores.
- **Computação** (Complemento à BNCC, 2022) — 141 habilidades, da Educação Infantil ao Ensino Médio.

As demais áreas têm um campo livre para o preenchimento manual das habilidades.

Os dados ficam **armazenados de forma permanente** em um banco de dados (Supabase),
acessível de **qualquer dispositivo**, e o **administrador** pode visualizar e
**baixar as listas separadas automaticamente por escola** (Excel ou CSV).

---

## Como funciona

- **Página inicial (`/`)** — formulário público de cadastro. Quem tem o link registra os participantes.
- **Página do administrador (`/admin`)** — protegida por senha. Mostra estatísticas, todos os cadastros agrupados por escola e os botões de download.
- **Armazenamento** — banco PostgreSQL no Supabase (plano gratuito). Todo acesso ao banco passa pelo servidor da aplicação, usando uma chave secreta que nunca é exposta no navegador.

---

## Passo a passo para publicar (GitHub + Vercel + Supabase)

Tempo estimado: ~20 minutos. Tudo pode ser feito no plano gratuito.

### 1. Criar o banco de dados (Supabase)

1. Acesse https://supabase.com e crie uma conta (pode entrar com o GitHub).
2. Clique em **New project**, dê um nome (ex.: `cadastro-sre`) e defina uma senha de banco. Escolha a região mais próxima (ex.: South America / São Paulo).
3. Aguarde o projeto ficar pronto. Vá em **SQL Editor → New query**, cole todo o conteúdo do arquivo [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**. Isso cria a tabela `cadastros`.
4. Vá em **Project Settings → API** e anote dois valores:
   - **Project URL** (algo como `https://xxxx.supabase.co`)
   - **service_role** (em *Project API keys* → revele e copie a chave `service_role`). **Essa chave é secreta.**

### 2. Enviar o código para o GitHub

1. Crie um repositório novo (vazio) em https://github.com/new.
2. No seu computador, com o conteúdo desta pasta:
   ```bash
   git init
   git add .
   git commit -m "Cadastro de formações da SRE"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
   git push -u origin main
   ```
   > O arquivo `.gitignore` já evita o envio de `node_modules`, `.next` e qualquer `.env`.

### 3. Publicar na Vercel

1. Acesse https://vercel.com e entre com o GitHub.
2. Clique em **Add New… → Project** e importe o repositório que você acabou de criar.
3. Em **Environment Variables**, adicione as três variáveis abaixo (use os valores do Supabase e uma senha forte de administrador):

   | Nome | Valor |
   |------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | a *Project URL* do Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | a chave *service_role* do Supabase |
   | `ADMIN_PASSWORD` | uma senha forte à sua escolha |

4. Clique em **Deploy**. Ao final, a Vercel fornece o endereço público (ex.: `https://cadastro-sre.vercel.app`).
   - Formulário de cadastro: o próprio endereço.
   - Painel do administrador: o endereço + `/admin`.

> Sempre que mudar variáveis de ambiente na Vercel, faça um **Redeploy** para aplicar.

---

## Rodar no seu computador (opcional, para testar antes)

```bash
npm install
cp .env.local.example .env.local   # edite com seus valores
npm run dev
```
Abra http://localhost:3000.

---

## Como usar

**Cadastrar participantes**
1. Selecione o tipo (Formação ou Informe), o tema e a data.
2. Preencha escola, função, nome e demais campos.
3. Em **Componente / Área**, ao escolher *Ciências Humanas e Sociais Aplicadas*, abre o menu de seleção das habilidades (busca por código ou palavra). Para outras áreas, há um campo livre.
4. O menu de **Computação** está sempre disponível (eixo transversal) e é opcional.
5. Clique em **Salvar cadastro**. Os campos do encontro (tipo, tema, data e escola) são mantidos para registrar vários participantes em sequência.

**Administrador**
1. Acesse `/admin` e informe a senha (`ADMIN_PASSWORD`).
2. Veja os totais e os cadastros agrupados por escola.
3. Baixe os dados:
   - **Excel (uma aba por escola)** — um único arquivo `.xlsx` com uma planilha para cada escola.
   - **CSV (todos)** — planilha única com todos os participantes.
   - **CSV desta escola** — botão em cada bloco de escola.
   Os arquivos abrem no Excel, Google Planilhas ou LibreOffice (acentuação preservada).

---

## Segurança e privacidade

- A chave `service_role` e a `ADMIN_PASSWORD` ficam **apenas no servidor** (variáveis de ambiente da Vercel) e nunca chegam ao navegador.
- A tabela tem *Row Level Security* ativada sem políticas públicas: ninguém consegue ler/gravar direto com a chave pública. Todo acesso passa pelas rotas da aplicação.
- Como há dados pessoais (nome, e-mail), use uma `ADMIN_PASSWORD` forte e compartilhe o link do `/admin` apenas com a equipe responsável (atenção à LGPD).

---

## Estrutura do projeto

```
app/
  layout.js                 Cabeçalho e layout
  page.js                   Formulário de cadastro
  globals.css               Estilos (identidade visual)
  admin/page.js             Painel do administrador (consulta e downloads)
  api/register/route.js     Gravação de um cadastro (servidor)
  api/admin/data/route.js   Leitura/exclusão protegida por senha (servidor)
components/
  HabilidadePicker.js       Menu de seleção de habilidades (busca + grupos)
lib/
  bncc.js                   Habilidades da BNCC (Ciências Humanas + Computação)
  supabase.js               Conexão com o banco (servidor)
supabase/
  schema.sql                Criação da tabela
.env.local.example          Modelo das variáveis de ambiente
```

## Fontes das habilidades
- Base Nacional Comum Curricular — área de Ciências Humanas e Sociais Aplicadas (Ensino Médio), MEC.
- Normas sobre Computação na Educação Básica — Complemento à BNCC (Parecer CNE/CEB nº 2/2022; Resolução CNE/CEB nº 1/2022), MEC.
