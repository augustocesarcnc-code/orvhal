const titulo = {
  login: "Entrar na conta",
  register: "Criar conta",
  forgot: "Esqueci a senha",
  reset: "Redefinir senha",
};

async function api(acao, valores) {
  const resposta = await fetch(
    "/api/" + acao,
    valores === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(valores),
        },
  );
  if (!resposta.headers.get("content-type")?.includes("application/json"))
    throw Error("O servidor de contas está indisponível neste endereço.");
  const dados = await resposta.json();
  if (!resposta.ok) throw Error(dados.error ?? "Não foi possível concluir.");
  return dados;
}

function elemento(tag, texto, pai) {
  const e = document.createElement(tag);
  if (texto) e.textContent = texto;
  pai.append(e);
  return e;
}

export function instalarConta(menu) {
  const controle = new AbortController();
  menu.addEventListener("orvhal-jogar", () => controle.abort(), { once: true });
  const atalho = elemento("button", "Minha conta", menu);
  atalho.type = "button";
  const caixa = document.createElement("dialog");
  caixa.id = "conta";
  caixa.setAttribute("aria-labelledby", "titulo-conta");
  document.body.append(caixa);
  let operacao = 0;
  let token;
  caixa.addEventListener("close", () => {
    operacao++;
  });
  atalho.addEventListener("click", abrirConta);

  function botao(pai, texto, acao) {
    const b = elemento("button", texto, pai);
    b.type = "button";
    b.onclick = acao;
    return b;
  }

  function moldura(nome) {
    caixa.replaceChildren();
    const cab = elemento("header", "", caixa);
    elemento("h2", nome, cab).id = "titulo-conta";
    botao(cab, "Fechar", () => caixa.close());
    const status = elemento("p", "", caixa);
    status.setAttribute("role", "status");
    return status;
  }

  async function abrirConta() {
    if (!caixa.open) caixa.showModal();
    const status = moldura("Conta Orvhal");
    status.textContent = "Consultando sessão…";
    const id = ++operacao;
    try {
      const dados = await api("session");
      if (id !== operacao) return;
      if (dados.account) mostrarConta(dados);
      else tela("login");
    } catch (e) {
      if (id === operacao) status.textContent = e.message;
    }
  }

  function mostrarConta(dados) {
    const status = moldura("Conta Orvhal");
    elemento("p", dados.account.email, caixa);
    elemento(
      "p",
      dados.account.verified
        ? "E-mail verificado."
        : "E-mail ainda não verificado.",
      caixa,
    );
    elemento(
      "p",
      "Os personagens desta versão continuam salvos neste dispositivo.",
      caixa,
    );
    if (!dados.account.verified) {
      if (dados.emailAvailable)
        botao(caixa, "Enviar nova verificação", async () => {
          try {
            status.textContent = (await api("resend", {})).message;
          } catch (e) {
            status.textContent = e.message;
          }
        });
      else status.textContent = "O envio de e-mail ainda não está configurado.";
    }
    botao(caixa, "Sair da conta", async () => {
      try {
        await api("logout", {});
        tela("login", "Sessão encerrada.");
      } catch (e) {
        status.textContent = e.message;
      }
    });
  }

  function campo(form, rotulo, nome, tipo, auto) {
    const label = elemento("label", rotulo, form);
    const input = elemento("input", "", label);
    input.name = nome;
    input.type = tipo;
    input.autocomplete = auto;
    input.required = true;
    input.maxLength = tipo === "password" ? 128 : 254;
    return input;
  }

  function tela(modo, mensagem = "") {
    const status = moldura(titulo[modo]);
    status.textContent = mensagem;
    const form = elemento("form", "", caixa);
    if (modo !== "reset") campo(form, "E-mail", "email", "email", "email");
    if (modo !== "forgot") {
      const input = campo(
        form,
        modo === "reset" ? "Nova senha" : "Senha",
        "password",
        "password",
        modo === "login" ? "current-password" : "new-password",
      );
      if (modo !== "login") input.minLength = 12;
    }
    const enviar = elemento(
      "button",
      modo === "forgot" ? "Enviar link" : titulo[modo],
      form,
    );
    enviar.type = "submit";
    form.onsubmit = async (e) => {
      e.preventDefault();
      enviar.disabled = true;
      const id = ++operacao;
      const valores = Object.fromEntries(new FormData(form));
      if (modo === "reset") valores.token = token;
      try {
        const dados = await api(modo, valores);
        if (id !== operacao) return;
        if (dados.account) {
          form.reset();
          mostrarConta(dados);
        } else if (modo === "reset") {
          token = null;
          tela("login", dados.message);
        } else status.textContent = dados.message;
      } catch (err) {
        if (id === operacao) status.textContent = err.message;
      } finally {
        enviar.disabled = false;
      }
    };
    if (modo !== "login") botao(caixa, "Voltar ao login", () => tela("login"));
    else {
      botao(caixa, "Criar conta", () => tela("register"));
      botao(caixa, "Esqueci a senha", () => tela("forgot"));
    }
  }

  function abrirLink() {
    const link = location.hash.match(
      /^#orvhal-(reset|verify)=([A-Za-z0-9_-]{43})$/,
    );
    if (link) {
      history.replaceState(null, "", location.pathname + location.search);
      if (!caixa.open) caixa.showModal();
      operacao++;
      if (link[1] === "reset") {
        token = link[2];
        tela("reset");
      } else {
        const status = moldura("Verificação de e-mail");
        api("verify", { token: link[2] })
          .then((d) => {
            status.textContent = d.message;
          })
          .catch((e) => {
            status.textContent = e.message;
          });
        botao(caixa, "Entrar", () => tela("login"));
      }
    }
  }
  window.addEventListener("hashchange", abrirLink, { signal: controle.signal });
  abrirLink();
}
