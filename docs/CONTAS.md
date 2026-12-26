# Contas do Orvhal

A 0.3.3 adiciona cadastro, login, logout, verificação e recuperação de senha à tela inicial. O servidor usa Python e SQLite, com senhas derivadas por scrypt, sessões revogáveis em cookies HttpOnly, limitação de tentativas e links de uso único. Redefinir a senha revoga as sessões anteriores.

Os três personagens importados do pacote são locais e independentes. A conta ainda precisa de integração com personagens persistidos no servidor e baú compartilhado.

## Execução

Para testar pelo próprio computador, execute a partir da raiz, usando uma pasta de dados fora da raiz estática.

```sh
python3 server/orvhal.py --database ../orvhal-data/contas.sqlite3 --local-http
```

Na prévia HTTPS, remova `--local-http`, defina `ORVHAL_PUBLIC_ORIGIN` com a origem pública exata e mantenha o banco fora da raiz pública. Guarde o banco em um volume persistente e inclua-o na rotina de backup. A especificação com email habilitado exige `ORVHAL_SMTP_HOST`, `ORVHAL_SMTP_FROM`, `ORVHAL_PUBLIC_ORIGIN` e, conforme o provedor, `ORVHAL_SMTP_PORT`, `ORVHAL_SMTP_USER` e `ORVHAL_SMTP_PASSWORD`. O transporte usa STARTTLS com validação de certificado. Cadastros ficam como não verificados enquanto a entrega estiver indisponível.

`npm run test:conta` usa Chromium e SQLite com um coletor local de mensagens. Valida cadastro, verificação, recuperação, invalidação do link, senha antiga rejeitada e login com a senha nova. Entrega externa exige configuração real do provedor.
