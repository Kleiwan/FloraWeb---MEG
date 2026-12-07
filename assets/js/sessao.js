const FloraSessao = (() => {
    const chaveSessao = 'floraweb.sessao.v1';
    const DURACAO_SESSAO_LEMBRADA = 7 * 24 * 60 * 60 * 1000;

    function encerrar() {
        localStorage.removeItem(chaveSessao);
        sessionStorage.removeItem(chaveSessao);
    }

    function salvarSessao(email, lembrar = false) {
      const agora = Date.now();
      const sessao = {
        versao: 2,
        email,
        lembrar,
        criadaEm: agora,
        expiraEm: lembrar ? agora + DURACAO_SESSAO_LEMBRADA : null
      };

      encerrar();
      const armazenamento = lembrar ? localStorage : sessionStorage;
      armazenamento.setItem(chaveSessao, JSON.stringify(sessao));
    }

    function obterSessaoValida() {
        const opcoes = [
            { armazenamento: localStorage, tipo: 'local' },
            { armazenamento: sessionStorage, tipo: 'sessao' }
        ];

        for (const opcao of opcoes) {
            const bruto = opcao.armazenamento.getItem(chaveSessao);
            if (!bruto) continue;

            let sessao;
            try {
                sessao = JSON.parse(bruto);
            } catch {
                opcao.armazenamento.removeItem(chaveSessao);
                continue;
            }

            if (!sessao || sessao.versao !== 2 || !sessao.email) {
                opcao.armazenamento.removeItem(chaveSessao);
                continue;
            }

            if (sessao.lembrar) {
                if (opcao.tipo !== 'local' || !sessao.expiraEm || Date.now() > sessao.expiraEm) {
                    opcao.armazenamento.removeItem(chaveSessao);
                    continue;
                }
            } else if (opcao.tipo !== 'sessao') {
                opcao.armazenamento.removeItem(chaveSessao);
                continue;
            }

            return sessao;
        }

        return null;
    }

    return { salvar: salvarSessao, obter: obterSessaoValida, encerrar };
})();
