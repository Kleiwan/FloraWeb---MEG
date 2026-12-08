const Flora = (() => {
    let pronto;
    function cliente() {
        if (!pronto) pronto = (async () => {
            const r = await fetch('/api/config');
            if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) throw Error('Abra o site pelo endereço da API do Flora Web.');
            const { url, chave } = await r.json();
            const storage = {
                getItem: k => sessionStorage.getItem(k) ?? localStorage.getItem(k),
                setItem(k,v) {
                    const persistir = localStorage.getItem('flora.auth.lembrar') === '1';
                    (persistir ? sessionStorage : localStorage).removeItem(k);
                    (persistir ? localStorage : sessionStorage).setItem(k,v);
                },
                removeItem(k) { localStorage.removeItem(k); sessionStorage.removeItem(k); }
            };
            return supabase.createClient(url,chave,{ auth:{storage} });
        })();
        return pronto;
    }
    function login() {
        const pagina = location.pathname.split('/').pop() || 'index.html';
        location.assign('login.html?voltar=' + encodeURIComponent(pagina + location.search));
    }
    function destino() {
        const alvo = new URLSearchParams(location.search).get('voltar') || '';
        return /^(index|forum|gestao|mapa|perfil|especies|sobre|institucional|informacoes)\.html(?:\?post=\d+)?$/.test(alvo) ? alvo : 'perfil.html';
    }
    async function permitirEscrita() {
        const {data,error} = await (await cliente()).auth.getSession();
        if (error) throw error;
        if (data.session) return true;
        if (confirm('Entre para contribuir com o Flora Web. Abrir a página de login?')) login();
        return false;
    }
    async function api(path, method='GET', data) {
        const { data:{session},error } = await (await cliente()).auth.getSession();
        if (error) throw error;
        const headers = { 'Content-Type':'application/json' };
        if (session) headers.Authorization = 'Bearer ' + session.access_token;
        const r = await fetch('/api/'+path,{method,headers,body:JSON.stringify(data)});
        const resultado = await r.json();
        if (!r.ok) {
            if (r.status === 401 && method !== 'GET' && confirm('Entre na sua conta para continuar. Abrir o login?')) login();
            throw Object.assign(Error(resultado.erro),{ status:r.status });
        }
        return resultado;
    }
    return { cliente, api, login, destino, permitirEscrita };
})();
