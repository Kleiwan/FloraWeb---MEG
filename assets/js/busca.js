(() => {
    const inicio = document.currentScript.hasAttribute('data-home') ? '' : 'index.html';

    function normalizarBusca(texto) {
        return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    }

    Vue.createApp({
        data() {
            return {
                termo: '',
                aberta: false,
                destinos: [
                    ['Panorama do Potengi', inicio + '#panorama', 'bairro habitantes vegetação cobertura verde'],
                    ['Diagnóstico territorial', inicio + '#diagnostico', 'indicadores ambientais áreas verdes'],
                    ['Sobre o Floraweb', inicio + '#sobre', 'projeto objetivos arborização'],
                    ['Ferramentas do Floraweb', inicio + '#ferramentas', 'plataforma serviços'],
                    ['Prioridades no mapa', inicio + '#prioridades', 'plantio áreas verdes manutenção'],
                    ['Mapa interativo', 'mapa.html', 'registrar local mapeamento'],
                    ['Recomendação de espécies', 'especies.html', 'árvores nativas porte plantio'],
                    ['Gestão e manutenção', 'gestao.html', 'registros acompanhamento'],
                    ['Conversas da comunidade', inicio + '#comunidade', 'publicações posts'],
                    ['Fórum', 'forum.html', 'comunidade discussões'],
                    ['Meu perfil', 'perfil.html', 'conta'],
                    ['Crie sua conta', 'cadastro.html', 'cadastro participar']
                ]
            };
        },
        computed: {
            resultados() {
                const palavras = normalizarBusca(this.termo).split(/\s+/);
                return this.destinos.filter(([titulo, , palavrasChave]) => {
                    const texto = normalizarBusca(titulo + ' ' + palavrasChave);
                    return palavras.every(palavra => texto.includes(palavra));
                });
            }
        },
        methods: {
            fecharAoSair(evento) {
                if (!evento.currentTarget.contains(evento.relatedTarget)) this.aberta = false;
            },
            fecharBusca() {
                this.$refs.campo.focus();
                this.aberta = false;
            }
        }
    }).mount('#busca-floraweb');
    document.getElementById('busca-floraweb').hidden = false;
})();
