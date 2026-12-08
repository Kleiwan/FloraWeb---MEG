const falha = (status, message) => Object.assign(new Error(message), { status });
function campo(input, nome, max, opcoes) {
    const valor = typeof input[nome] === 'string' ? input[nome].trim() : '';
    if (!valor || valor.length > max || (opcoes && !opcoes.includes(valor))) throw falha(400, 'Confira o campo ' + nome + '.');
    return valor;
}

export async function atender(db, usuario, metodo, url, input) {
    const rota = url.pathname;
    const autorId = usuario?.id;
    if ((metodo !== 'GET' || rota.startsWith('/api/perfil')) && !autorId)
        throw falha(401, 'Entre na sua conta para continuar.');
    if (rota === '/api/perfil') {
        if (input.id !== undefined && input.id !== autorId) throw falha(403,'Você só pode editar o próprio perfil.');
        const where = { id: autorId };
        if (metodo === 'GET') {
            const perfil = await db.perfil.findUniqueOrThrow({ where });
            const [posts, locais, curtidas] = await Promise.all([
                db.publicacao.count({ where:{autorId} }), db.registroMapa.count({ where:{autorId} }), db.curtida.count({ where:{autorId} })
            ]);
            return { ...perfil, email:usuario.email, posts, locais, curtidas };
        }
        if (metodo === 'PATCH') return { ...await db.perfil.update({ where, data: {
            nome: campo(input, 'nome', 60), bairro: campo(input, 'bairro', 80)
        }}), email: usuario.email };
    }
    if (rota === '/api/locais') {
        if (metodo === 'GET') return db.registroMapa.findMany({ where: { situacao: 'Publicado' }, orderBy: { id: 'desc' } });
        if (metodo === 'POST') {
            const { lat = null, lng = null } = input;
            if (!(lat === null && lng === null) && !(Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180))
                throw falha(400, 'Informe latitude e longitude válidas juntas.');
            return db.registroMapa.create({ data: { autorId, lat, lng, nome: campo(input, 'nome', 100),
                categoria: campo(input, 'categoria', 40, ['Área verde','Plantio','Manutenção']), observacao: campo(input, 'observacao', 500) } });
        }
    }
    const registro = /^\/api\/locais\/(\d{1,19})$/.exec(rota);
    if (registro && metodo === 'PATCH') {
        if (usuario?.app_metadata?.flora_admin !== true) throw falha(403,'Apenas a administração pode alterar o registro.');
        const data = {};
        const opcoes = { situacao:['Pendente','Publicado','Oculto'], andamento:['Pendente','Em avaliação','Em andamento','Concluído'], prioridade:['A definir','Baixa','Média','Alta'] };
        for (const [nome, valores] of Object.entries(opcoes)) if (nome in input) data[nome] = campo(input,nome,30,valores);
        if (!Object.keys(data).length) throw falha(400,'Informe a alteração.');
        return db.registroMapa.update({ where:{id:BigInt(registro[1])},data });
    }
    const include = { comentarios: { orderBy: { id: 'asc' } }, _count: { select: { curtidas: true } } };
    if (autorId) include.curtidas = { where: { autorId }, select: { publicacaoId: true } };
    if (rota === '/api/publicacoes') {
        if (metodo === 'GET') return db.publicacao.findMany({ include, orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }],
            ...(url.searchParams.get('limite') === '3' ? { take: 3 } : {}) });
        if (metodo === 'POST') {
            const {nome:autorNome} = await db.perfil.findUniqueOrThrow({where:{id:autorId}, select:{nome:true}});
            return db.publicacao.create({ include, data: { autorId, autorNome, titulo: campo(input,'titulo',120),
            categoria: campo(input,'categoria',20,['Dúvidas','Arborização']), texto: campo(input,'texto',4000) } });
        }
    }
    const match = /^\/api\/publicacoes\/(\d{1,19})\/(comentarios|curtida)$/.exec(rota);
    if (match && BigInt(match[1]) <= 9223372036854775807n) {
        const publicacaoId = BigInt(match[1]);
        const chave = { publicacaoId, autorId };
        if (match[2] === 'comentarios' && metodo === 'POST') {
            const {nome:autorNome} = await db.perfil.findUniqueOrThrow({where:{id:autorId}, select:{nome:true}});
            return db.comentario.create({ data: { ...chave, autorNome, texto: campo(input,'texto',1000) } });
        }
        if (match[2] === 'curtida' && metodo === 'PUT') return db.curtida.createMany({ data: [chave], skipDuplicates: true });
        if (match[2] === 'curtida' && metodo === 'DELETE') return db.curtida.deleteMany({ where: chave });
    }
    throw falha(404, 'Recurso não encontrado.');
}

