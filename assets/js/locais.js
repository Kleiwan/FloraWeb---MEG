const FloraLocais = {
    async ler() {
        const locais = await Flora.api('locais');
        return locais.map(local => ({ ...local, visibilidade:local.situacao, situacao:local.andamento }));
    },
    async adicionar(dados) {
        const local = await Flora.api('locais','POST',dados);
        return { ...local, visibilidade:local.situacao, situacao:local.andamento };
    }
};
