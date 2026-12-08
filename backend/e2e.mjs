// Executar somente em homologação: cria conteúdo real identificado no título.
import assert from 'node:assert/strict';
const campos = ['FLORA_TEST_URL','FLORA_TEST_A_EMAIL','FLORA_TEST_A_SENHA','FLORA_TEST_B_EMAIL','FLORA_TEST_B_SENHA'];
if (campos.some(chave => !process.env[chave])) throw Error('Configure a URL de homologação e as duas contas de teste.');
if (process.env.FLORA_TEST_A_EMAIL === process.env.FLORA_TEST_B_EMAIL) throw Error('Use duas contas distintas.');
const {chromium} = await import('playwright');
const browser = await chromium.launch();
const nome = 'Teste de integração ' + new Date().toISOString();
async function pagina() {
    const context = await browser.newContext({baseURL:process.env.FLORA_TEST_URL});
    // O teste verifica a posição do marcador nos dados e no Leaflet.
    await context.route('https://tile.openstreetmap.org/**',r=>r.abort());
    return context.newPage();
}
async function entrar(p,letra) {
    await p.goto('/perfil.html');
    await p.waitForURL('**/login.html?voltar=perfil.html');
    await p.locator('#email').fill(process.env['FLORA_TEST_'+letra+'_EMAIL']);
    await p.locator('#senha').fill(process.env['FLORA_TEST_'+letra+'_SENHA']);
    await p.locator('#form-login [type=submit]').click();
    await p.waitForURL('**/perfil.html');
    return p.evaluate(()=>Flora.api('perfil'));
}
try {
    const visitante = await pagina();
    await visitante.goto('/perfil.html');
    await visitante.waitForURL('**/login.html?voltar=perfil.html');
    assert.equal((await visitante.request.post('/api/publicacoes',{data:{}})).status(),401);
    const a = await pagina(), b = await pagina();
    const perfilA = await entrar(a,'A'), perfilB = await entrar(b,'B');
    assert.notEqual(perfilA.id,perfilB.id);
    await a.goto('/forum.html');
    await a.getByRole('button',{name:'Nova publicação'}).click();
    const modal = a.locator('dialog[open]');
    await modal.locator('input').fill(nome);
    await modal.locator('select').selectOption('Dúvidas');
    await modal.locator('textarea').fill('Publicação de homologação.');
    await modal.getByRole('button',{name:'Publicar',exact:true}).click();
    await a.getByRole('button',{name:'Abrir publicação: '+nome,exact:true}).click();
    await a.getByLabel('Seu comentário').fill('Comentário de homologação.');
    await a.getByRole('button',{name:'Comentar',exact:true}).click();
    await a.getByText('Comentário de homologação.',{exact:false}).last().waitFor();
    await a.getByRole('button',{name:'Curtir (0)',exact:true}).click();
    await a.getByRole('button',{name:'Descurtir (1)',exact:true}).waitFor();
    const post = await a.evaluate(async nome => (await Flora.api('publicacoes')).find(p=>p.titulo===nome),nome);
    assert.equal(post.autorId,perfilA.id);
    await a.evaluate(id=>Flora.api('publicacoes/'+id+'/curtida','PUT'),post.id);
    await a.goto('/mapa.html');
    await a.locator('.leaflet-container').click({position:{x:110,y:150}});
    await a.getByRole('button',{name:/Registrar novo local/}).click();
    await a.locator('#nome-local').fill(nome);
    await a.locator('#categoria-local').selectOption('Plantio');
    await a.locator('#observacao-local').fill('Local de homologação.');
    await a.getByRole('button',{name:'Revisar registro'}).click();
    await a.getByRole('button',{name:'Salvar registro'}).click();
    await a.locator('dialog[open]').waitFor({state:'hidden'});
    await b.goto('/index.html');
    await b.locator('#conversas').getByRole('link').filter({hasText:nome}).click();
    await b.getByRole('heading',{name:nome,exact:true}).waitFor();
    await b.getByText('Comentário de homologação.',{exact:false}).waitFor();
    await b.getByRole('button',{name:'Curtir (1)',exact:true}).waitFor();
    await b.goto('/mapa.html');
    await b.locator('.leaflet-marker-icon').filter({visible:true}).first().waitFor();
    assert.equal(await b.locator('.leaflet-marker-icon').evaluateAll((els,n)=>els.some(el=>el.title===n),nome),true);
    await b.goto('/gestao.html');
    await b.getByRole('row').filter({hasText:nome}).waitFor();
    const erros = await b.evaluate(async id => {
        async function status(path,method,data) {
            try { await Flora.api(path,method,data); return 200; } catch(e) { return e.status; }
        }
        return [await status('perfil','PATCH',{id,nome:'Edição recusada',bairro:'Potengi'}),
            await status('locais','POST',{nome:'Teste',observacao:'Teste',categoria:'Plantio',lat:91,lng:0})];
    },perfilA.id);
    assert.deepEqual(erros,[403,400]);
    console.log('Fluxo com visitante e duas contas concluído. Registros identificados por',nome);
} finally { await browser.close(); }

