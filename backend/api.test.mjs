import test from 'node:test';
import assert from 'node:assert/strict';
import { atender } from './api.mjs';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const a = {id:'conta-a',email:'a@example.test'};
const b = {id:'conta-b',email:'b@example.test'};
const url = path => new URL('/api/'+path,'http://localhost');
const erro = status => e => e.status === status;

test('visitante: perfil e todas as gravações exigem autenticação', async () => {
    for (const [method,path] of [['GET','perfil'],['POST','locais'],['POST','publicacoes'],['POST','publicacoes/1/comentarios'],['PUT','publicacoes/1/curtida'],['DELETE','publicacoes/1/curtida']])
        await assert.rejects(atender({},null,method,url(path),{}),erro(401));
});
test('perfil e administração são restritos à conta validada',async () => {
    await assert.rejects(atender({},a,'PATCH',url('perfil'),{id:b.id}),erro(403));
    await assert.rejects(atender({},b,'PATCH',url('locais/1'),{prioridade:'Alta'}),erro(403));
    const db = {perfil:{update:async q => {assert.deepEqual(q.where,{id:a.id});return q.data;}}};
    assert.equal((await atender(db,a,'PATCH',url('perfil'),{nome:'A',bairro:'Potengi'})).email,a.email);
});
test('registros com e sem posição e validação das coordenadas',async () => {
    const db = {registroMapa:{create:async ({data})=>data}};
    const body={nome:'Praça',categoria:'Plantio',observacao:'Teste',autorId:b.id};
    for(const ponto of [{lat:0,lng:0},{}]) {
        const registro=await atender(db,a,'POST',url('locais'),{...body,...ponto});
        assert.equal(registro.autorId,a.id);
        assert.equal(registro.lat,ponto.lat??null);
    }
    for(const ponto of [{lat:1},{lng:2},{lat:91,lng:0},{lat:0,lng:-181},{lat:'0',lng:0}])
        await assert.rejects(atender(db,a,'POST',url('locais'),{...body,...ponto}),erro(400));
});
test('fórum, autoria, leitura pública, três recentes e chave de curtida',async () => {
    const posts=[],comments=[],likes=new Set();
    const db={
        perfil:{findUniqueOrThrow:async({where})=>{assert.equal(where.id,a.id);return {nome:'Conta A'};}},
        publicacao:{create:async({data})=>{posts.push(data);return data;},findMany:async q=>{
            assert.deepEqual(q.orderBy,[{criadoEm:'desc'},{id:'desc'}]);assert.equal(q.take,3);return posts;
        }},
        comentario:{create:async({data})=>comments.push(data)},
        curtida:{createMany:async q=>{assert.equal(q.skipDuplicates,true);likes.add(JSON.stringify(q.data[0],(_,v)=>typeof v==='bigint'?String(v):v));},
            deleteMany:async({where})=>likes.delete(JSON.stringify(where,(_,v)=>typeof v==='bigint'?String(v):v))}
    };
    const body={titulo:'Teste',texto:'Mensagem',categoria:'Dúvidas',autorId:b.id};
    await assert.rejects(atender(db,a,'POST',url('publicacoes'),{...body,categoria:'Outra'}),erro(400));
    await atender(db,a,'POST',url('publicacoes'),body);
    await atender(db,a,'POST',url('publicacoes/1/comentarios'),body);
    assert.equal(comments[0].autorId,a.id);
    for(const user of [null,b]) assert.equal((await atender(db,user,'GET',url('publicacoes?limite=3'),{}))[0].autorId,a.id);
    for(let i=0;i<2;i++) await atender(db,a,'PUT',url('publicacoes/1/curtida'),{});
    assert.equal(likes.size,1);
    await atender(db,a,'DELETE',url('publicacoes/1/curtida'),{});assert.equal(likes.size,0);
});
test('perfil envia visitante para login e só aceita retorno interno conhecido',async () => {
    let app,destino;
    const location={pathname:'/perfil.html',search:'',assign:url=>{destino=url;}};
    const scope=vm.createContext({Vue:{createApp: config=>{app=config;return {mount(){}};}},location, URLSearchParams});
    const load = path=>readFileSync(new URL(path,import.meta.url),'utf8');
    vm.runInContext(load('../assets/js/sessao.js'),scope);
    vm.runInContext("Flora.api = async () => {throw Object.assign(Error(),{status:401});}",scope);
    const perfil=load('../perfil.html');vm.runInContext(perfil.match(/<script>([\s\S]*?)<\/script>/)[1],scope);
    await app.mounted.call({});assert.equal(destino,'login.html?voltar=perfil.html');
    location.search='?voltar=https://example.test';assert.equal(vm.runInContext('Flora.destino()',scope),'perfil.html');
    location.search='?voltar=forum.html%3Fpost%3D42';assert.equal(vm.runInContext('Flora.destino()',scope),'forum.html?post=42');
});
