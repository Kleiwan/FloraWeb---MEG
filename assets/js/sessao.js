const Flora = (() => {
    let pronto;

    function cliente() {
        if (!pronto) {
            pronto = (async () => {
                const url = 'https://ywpjsgitgcoidrhvcshf.supabase.co';
                const chave = 'sb_publishable_NVeb49WMeYRE1a8aB090gA_Xr5qa1bm';

                if (!window.supabase) {
                    throw Error('Não foi possível carregar o SDK do Supabase.');
                }

                const storage = {
                    getItem(chave) {
                        return sessionStorage.getItem(chave) ?? localStorage.getItem(chave);
                    },
                    setItem(chave, valor) {
                        const lembrar = localStorage.getItem('flora.auth.lembrar') === '1';
                        const atual = lembrar ? localStorage : sessionStorage;
                        const outro = lembrar ? sessionStorage : localStorage;

                        outro.removeItem(chave);
                        atual.setItem(chave, valor);
                    },
                    removeItem(chave) {
                        localStorage.removeItem(chave);
                        sessionStorage.removeItem(chave);
                    }
                };

                return window.supabase.createClient(url, chave, { auth: { storage } });
            })();
        }

        return pronto;
    }

    function login() {
        const pagina = location.pathname.split('/').pop() || 'index.html';
        location.assign('login.html?voltar=' + encodeURIComponent(pagina + location.search));
    }

    function destino() {
        const alvo = new URLSearchParams(location.search).get('voltar') || '';
        const permitido = /^(index|forum|gestao|mapa|perfil|especies|sobre|institucional|informacoes)\.html(?:\?post=\d+)?$/;
        return permitido.test(alvo) ? alvo : 'perfil.html';
    }

    async function permitirEscrita() {
        const { data, error } = await (await cliente()).auth.getSession();
        if (error) throw error;
        if (data.session) return true;

        if (confirm('Entre para contribuir com o FloraWeb. Abrir a página de login?')) {
            login();
        }

        return false;
    }

    async function usuario() {
        const { data, error } = await (await cliente()).auth.getSession();
        if (error) throw error;

        if (!data.session) {
            throw Object.assign(Error('Entre na sua conta para continuar.'), { status: 401 });
        }

        return data.session.user;
    }

    async function dados(consulta) {
        const { data, error } = await consulta;
        if (error) throw error;
        return data;
    }

    return { cliente, login, destino, permitirEscrita, usuario, dados };
})();