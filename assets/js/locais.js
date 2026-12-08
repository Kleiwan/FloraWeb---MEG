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
    return { ler, adicionar };
})();