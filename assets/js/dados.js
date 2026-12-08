const FloraDados = (() => {
    const camposPost = 'id::text,titulo,texto,categoria,autorNome:autor_nome,criadoEm:criado_em';

    async function perfil() {
        const usuario = await Flora.usuario();
        const banco = await Flora.cliente();

        async function contar(tabela, campo) {
            const { count, error } = await banco.from(tabela)
                .select(campo, { count: 'exact', head: true })
                .eq('autor_id', usuario.id);

            if (error) throw error;
            return count;
        }
        const [perfil, posts, locais, curtidas] = await Promise.all([
            Flora.dados(banco.from('perfis').select('id,nome,bairro').eq('id', usuario.id).single()),
            contar('publicacoes', 'id'),
            contar('registros_mapa', 'id'),
            contar('curtidas', 'publicacao_id')
        ]);
        return { ...perfil, email: usuario.email, posts, locais, curtidas };
    }

    async function editarPerfil({ nome, bairro }) {
        const usuario = await Flora.usuario();
        const banco = await Flora.cliente();

        return Flora.dados(banco.from('perfis').update({ nome, bairro })
            .eq('id', usuario.id).select('id,nome,bairro').single());
    }

    async function recentes() {
        const banco = await Flora.cliente();

        return Flora.dados(banco.from('publicacoes').select(camposPost)
            .order('criado_em', { ascending: false })
            .order('id', { ascending: false })
            .limit(3));
    }

    async function publicacoes() {
        const banco = await Flora.cliente();
        const { data, error } = await banco.auth.getSession();
        if (error) throw error;

        const autor = data.session?.user.id;
        const campos = camposPost + ',comentarios(id::text,texto,autorNome:autor_nome),total:curtidas(count)'
            + (autor ? ',minhas:curtidas(publicacao_id)' : '');

        let consulta = banco.from('publicacoes').select(campos)
            .order('criado_em', { ascending: false })
            .order('id', { ascending: false })
            .order('id', { referencedTable: 'comentarios' });

        if (autor) consulta = consulta.eq('minhas.autor_id', autor);

        const lista = await Flora.dados(consulta);

        return lista.map(({ total, minhas, ...post }) => ({
            ...post,
            _count: { curtidas: total[0]?.count ?? 0 },
            curtidas: minhas ?? []
        }));
    }

    async function publicar({ titulo, texto, categoria }) {
        await Flora.usuario();
        const banco = await Flora.cliente();

        const post = await Flora.dados(banco.from('publicacoes')
            .insert({ titulo, texto, categoria }).select(camposPost).single());

        return { ...post, comentarios: [], curtidas: [], _count: { curtidas: 0 } };
    }

    async function comentar(id, texto) {
        await Flora.usuario();
        const banco = await Flora.cliente();

        await Flora.dados(banco.from('comentarios').insert({ publicacao_id: id, texto }));
    }

    async function curtir(id, ativa) {
        const usuario = await Flora.usuario();
        const banco = await Flora.cliente();

        if (ativa) {
            const { error } = await banco.from('curtidas').insert({ publicacao_id: id });
            if (error && error.code !== '23505') throw error;
            return;
        }
        await Flora.dados(banco.from('curtidas').delete()
            .eq('publicacao_id', id).eq('autor_id', usuario.id));
    }
    return { perfil, editarPerfil, recentes, publicacoes, publicar, comentar, curtir };
})();