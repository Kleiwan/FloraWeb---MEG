const FloraLocais = (() => {
    const chave = 'floraweb.locais-potengi.v1';

    function ler() {
        const registros = JSON.parse(localStorage.getItem(chave) || '[]');
        if (!Array.isArray(registros)) throw new Error('Lista de registros inválida.');
        return registros;
    }

    function adicionar(dados) {
        const registros = ler();
        // Os seis primeiros IDs pertencem aos locais demonstrativos.
        const id = Math.max(6, ...registros.map(local => local.id)) + 1;
        registros.push({ ...dados, id, prioridade: 'A definir', situacao: 'Pendente' });
        localStorage.setItem(chave, JSON.stringify(registros));
        return registros;
    }

    return { chave, ler, adicionar };
})();
