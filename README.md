# Obra 3D (primeira versão)

Foto ou desenho da planta → 3D por etapas → orçamento estimado.

    web/  Next.js 16 + TypeScript + React Three Fiber
    api/  Java 21 + Spring Boot 3.5 + JPA
    db    PostgreSQL 16 (docker compose)

## Rodar

Precisa de Java 21, Maven, Node 20.9 ou mais novo e Docker.

    # 1. banco
    docker compose up -d

    # 2. API (porta 8080)
    cd api
    export ANTHROPIC_API_KEY="sua-chave"        # PowerShell: $env:ANTHROPIC_API_KEY="sua-chave"
    mvn spring-boot:run

    # 3. tela (outro terminal)
    cd web
    npm install
    npm run dev                                  # http://localhost:3000

Sem a chave da API, tudo funciona menos "Ler foto da planta com IA".
A chave é da API (console da Anthropic), cobrada por uso. Nunca coloque no código ou no Git.

## Como usar
1. Crie o projeto e toque em "Carregar exemplo" para conhecer.
2. Com planta real: envie a foto, confira as paredes e calibre (selecione uma parede e digite a medida real).
3. Marque cada parede como existente, nova ou demolir.
4. Ajuste seus preços na aba Orçamento e salve.

## Testes
    cd api && mvn test

## Limites desta versão
- Sem login: a API só escuta em localhost. Não publique antes de ter autenticação.
- Paredes retas, um pavimento, telhado de duas águas sobre o retângulo da casa.
- Piso e telhado são aproximados pelo retângulo que envolve as paredes.
- Orçamento é estimativa; não substitui o responsável técnico.

## Onde mexer
- Regra de orçamento: api/.../orcamento/Orcamento.java
- Instrução para a IA: api/.../planta/AnaliseService.java
- Geometria 3D: web/components/Cena3D.tsx
- Editor da planta: web/components/Editor2D.tsx
