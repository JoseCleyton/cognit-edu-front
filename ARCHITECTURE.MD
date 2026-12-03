# 📚 CognitEdu — Documentação do Produto e Especificação Técnica

## 1. Visão Geral do Produto
O **CognitEdu** é uma plataforma SaaS B2B de inteligência pedagógica e gestão por exceção, projetada inicialmente para **escolas particulares**, com roadmap estratégico de escalabilidade para o **setor público** (redes municipais e estaduais). 

O sistema foca em resolver o gargalo da análise de desempenho escolar, utilizando Inteligência Artificial para processar dados de avaliações, identificar lacunas de aprendizado em tempo real e gerar planos de reforço individualizados, operando com resiliência total mesmo em ambientes com instabilidade de conexão à internet (**offline-first**).

---

## 2. Descrição Detalhada dos Módulos e Features

### A. Módulo de Gestão Multi-tenant & Identidade
* **Isolamento Lógico por Escola (Schema-per-tenant):** Cada instituição possui seu próprio espaço isolado no banco de dados, garantindo privacidade, segurança e conformidade estrita com a LGPD.
* **Autenticação Flexível & RBAC (Controle de Acesso Baseado em Papéis):** 
  * Perfis definidos: `GESTOR_REDE`, `DIRETOR`, `PROFESSOR` e `ALUNO`.
  * Suporte a autenticação via JWT, integração com Google Workspace (OAuth2) e preparação para Microsoft Entra ID / Gov.br.

### B. Módulo de Ingestão de Dados & Avaliações
* **Coleta Híbrida:** Importação de notas e gabaritos via planilhas estruturadas (Excel/CSV) e captura de dados de provas por dispositivos móveis.
* **Resiliência Offline (PWA):** Professores podem registrar notas, presenças e avaliações mesmo sem sinal de internet. Os dados são salvos localmente (IndexedDB) e sincronizados automaticamente com o servidor assim que a conexão é restabelecida.

### C. Módulo de Diagnóstico Pedagógico por IA (LangChain4j)
* **Análise de Erros por Turma:** Processamento automático das respostas das avaliações para identificar quais descritores/conteúdos da BNCC tiveram maior índice de erro.
* **Geração de Trilhas de Aprendizagem:** Criação automatizada de planos de reforço escolar personalizados para os alunos que apresentaram defasagem em competências específicas.

### D. Módulo de Dashboards & Gestão por Exceção
* **Portal do Diretor / Gestor:** 
  * Alertas preditivos em tempo real de alunos em risco crítico de retenção ou evasão escolar.
  * Mapas de calor de desempenho pedagógico cruzando turmas, disciplinas e séries.
  * Indicadores de engajamento do corpo docente no uso das ferramentas da plataforma.
* **Portal do Professor:** Visibilidade rápida da saúde pedagógica de suas turmas e validação das sugestões de intervenção propostas pela IA.

---

## 3. Especificação Técnica da Arquitetura

### 3.1 Stack Tecnológica
* **Backend:** Java 21, Spring Boot 3.x, Spring Data JPA, Spring Security, LangChain4j.
* **Banco de Dados & Vetores:** PostgreSQL 16 com extensão **`pgvector`** (para armazenamento de embeddings educacionais e buscas semânticas / RAG).
* **Frontend:** Angular 18+ (Standalone Components, Signals, RxJS), Angular Material, Progressive Web App (PWA) com Service Workers.
* **Armazenamento Local / Offline:** IndexedDB via Dexie.js com fila de sincronização baseada em UUIDs no cliente.
* **Containerização:** Docker & Docker Compose.

---

### 3.2 Arquitetura de Dados & Multi-Tenancy (Schema-per-Tenant)

O backend implementa um mecanismo dinâmico para chaveamento de schemas no PostgreSQL por requisição:

1. **`TenantContext` (`ThreadLocal`):** Armazena o identificador do tenant ativo durante o ciclo da thread da requisição HTTP.
2. **`TenantInterceptor` (`HandlerInterceptor`):** Intercepta todas as requisições HTTP recebidas, extrai o cabeçalho **`X-Tenant-ID`** enviado pelo frontend e injeta no `TenantContext` (com limpeza garantida no `afterCompletion`).
3. **Hibernate Resolvers:**
   * `CurrentTenantIdentifierResolver`: Retorna o tenant atual armazenado na thread.
   * `MultiTenantConnectionProvider`: Direciona as conexões JDBC para o schema correspondente (`SET search_path TO <tenant_schema>`).

---

### 3.3 Integração com Inteligência Artificial (LangChain4j)

* **Pipeline Assíncrono (`@Async` / Virtual Threads):** As chamadas de diagnóstico pedagógico via LLM rodam em threads secundárias para não bloquear a thread principal da API.
* **Estruturação de Prompts:** Utilização de modelos de linguagem (como Gemini Flash ou Llama 3.3 via API) configurados para retornar estritamente objetos JSON mapeados para **Java Records** no backend, garantindo tipagem forte e integridade de dados.

---

### 3.4 Segurança, CORS e Redes

* **CORS Global:** Configurado explicitamente para aceitar conexões do frontend de desenvolvimento (`http://localhost:4200`) e expor os cabeçalhos customizados (`X-Tenant-ID`, `Authorization`).
* **Proteção de Endpoints:** Filtros de segurança JWT com liberação explícita para requisições de pré-voo (`OPTIONS`).