const FloraLocais = (() => {
    const campos = 'id::text,nome,categoria,observacao,lat:latitude,lng:longitude,situacao,prioridade,andamento';

    function paraTela(local) {
        return {
            ...local,
            visibilidade: local.situacao,
            situacao: local.andamento
        };
    }

    async function ler() {
        const banco = await Flora.cliente();

        const locais = await Flora.dados(banco.from('registros_mapa').select(campos)
            .eq('situacao', 'Publicado')
            .order('id', { ascending: false }));

        return locais.map(paraTela);
    }

    async function adicionar({ nome, categoria, observacao, lat = null, lng = null }) {
        await Flora.usuario();
        const banco = await Flora.cliente();

        const local = await Flora.dados(banco.from('registros_mapa')
            .insert({ nome, categoria, observacao, latitude: lat, longitude: lng })
            .select(campos).single());

        return paraTela(local);
    }

    async function meusIds() {
        const banco = await Flora.cliente();
        const { data, error } = await banco.auth.getSession();

        if (error) throw error;
        if (!data.session) return [];

        const linhas = await Flora.dados(banco.from('registros_mapa')
            .select('id::text').eq('autor_id', data.session.user.id));

        return linhas.map(local => local.id);
    }

    async function atualizar(id, { nome, categoria, observacao, lat, lng }) {
        const autor = await Flora.usuario();
        const banco = await Flora.cliente();

        const local = await Flora.dados(banco.from('registros_mapa')
            .update({ nome, categoria, observacao, latitude: lat, longitude: lng })
            .eq('id', id)
            .eq('autor_id', autor.id)
            .select(campos).single());

        return paraTela(local);
    }

    async function atualizarGestao(id, { categoria, prioridade, situacao }) {
        const autor = await Flora.usuario();
        const banco = await Flora.cliente();

        const local = await Flora.dados(banco.from('registros_mapa')
            .update({
                categoria,
                prioridade,
                andamento: situacao
            })
            .eq('id', id)
            .eq('autor_id', autor.id)
            .select(campos).single());

        return paraTela(local);
    }

    async function excluir(id) {
        const autor = await Flora.usuario();
        const banco = await Flora.cliente();

        await Flora.dados(banco.from('registros_mapa').delete()
            .eq('id', id)
            .eq('autor_id', autor.id)
            .select('id').single());
    }

    return {
        ler,
        adicionar,
        meusIds,
        atualizar,
        atualizarGestao,
        excluir
    };
})();
