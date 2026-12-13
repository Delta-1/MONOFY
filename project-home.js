(() => {
  'use strict';
  const types = new Map([
    ['Monografia', ['Páginas previstas',12,'Recorte, introdução, desenvolvimento e conclusão.','Cole o rascunho ou liste as ideias principais.']],
    ['Trabalho acadêmico', ['Páginas previstas',5,'Objetivo, desenvolvimento e fechamento.','Cole o texto inicial ou as orientações do trabalho.']],
    ['Informe ou relatório', ['Páginas previstas',4,'Contexto, observações, análise e conclusão.','Cole observações, dados e instruções para o relatório.']],
    ['Apresentação em slides', ['Slides previstos',6,'Capa e sequência de slides editáveis.','Cole os pontos da apresentação, de preferência um por linha.']],
    ['Resumo', ['Páginas previstas',1,'Ideia central, pontos principais e síntese.','Cole suas notas ou o texto que será resumido.']],
    ['Questionário ou prova', ['Questões previstas',10,'Instruções e espaços de questões para docentes.','Cole as perguntas já preparadas, uma por linha.']],
  ]);
  const SLIDES='Apresentação em slides', EXAM='Questionário ou prova';
  const isSlides=type=>type===SLIDES;
  const unit=type=>isSlides(type)?'slides':type===EXAM?'questões':'páginas';
  function count(type, amount) {
    const fallback=types.get(type)?.[1]||5;
    const max=type===EXAM?30:isSlides(type)?16:250;
    return Math.max(type===SLIDES?3:1,Math.min(max,parseInt(amount,10)||fallback));
  }
  function bindWizard(wizard){
    const type=wizard.querySelector('#mw-type'), amount=wizard.querySelector('#mw-pages');
    if(!type||!amount)return;
    const selectLabel=type.closest('label');
    selectLabel.parentNode.querySelectorAll('.mh-type-help').forEach(e=>e.remove());
    const help=document.createElement('p');
    help.className='mw-help mh-type-help';help.id='mh-type-help';help.textContent='Escolha o que deseja criar neste projeto.';
    selectLabel.after(help);type.setAttribute('aria-describedby',help.id);
    const amountLabel=amount.closest('label').firstChild;
    const amountHelp=amount.closest('label').nextElementSibling;
    const draft=wizard.querySelector('#mw-draft'), draftLabel=draft.closest('label').firstChild;
    const form=wizard.querySelector('form');
    function update(prefill=false){
      const kind=type.value, spec=types.get(kind);
      amountLabel.textContent=(spec?.[0]||'Tamanho aproximado');
      amount.min=kind===SLIDES?3:1;
      amount.max=kind===EXAM?30:kind===SLIDES?16:250;
      if(prefill)amount.value=spec?.[1]||'';
      const showAmount=kind===SLIDES||kind===EXAM;
      amount.closest('label').hidden=!showAmount;
      amountHelp.hidden=!showAmount;
      amount.disabled=!showAmount;
      if(!showAmount)amount.value='';
      help.textContent=spec?.[2]||'Escolha o que deseja criar neste projeto.';
      amountHelp.textContent=kind===SLIDES?'O deck inicial tem de 3 a 16 slides. Você pode adicionar mais depois.'
        :kind===EXAM?'O modelo inicial tem até 30 questões. Não gera gabarito automaticamente.'
        :'A quantidade é só uma meta. O editor não limita a exportação.';
      draftLabel.textContent=kind===EXAM?'Perguntas que você já preparou':kind===SLIDES?'Pontos da apresentação':'Material que você já escreveu';
      draft.placeholder=spec?.[3]||'Cole aqui o material que você já tem.';
    }
    type.addEventListener('change',()=>update(true));
    form.addEventListener('reset',()=>queueMicrotask(()=>update(true)));
    update();
  }
  const splitLines=text=>text.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  function sections({type,amount,draft}, paragraph){
    const first=draft?splitLines(draft).map(paragraph).join(''):'';
    function section(title,content){return {id:'sec-prep-'+crypto.randomUUID(), title,content:content||'<p><br></p>'};}
    if(type===EXAM){
      const questions=splitLines(draft), n=Math.max(count(type,amount),Math.min(questions.length,30));
      return [section('Instruções da avaliação',paragraph('[Indique duração, pontuação e orientações para a turma.]')),
        ...Array.from({length:n},(_,i)=>section('Questão '+(i+1),paragraph(questions[i]||'[Escreva o enunciado e, se houver, as alternativas.]')+'<p><br></p>')),
        ...(questions.length>n?[section('Perguntas adicionais',questions.slice(n).map(paragraph).join(''))]:[])];
    }
    if(type===SLIDES)return [section('Notas da apresentação',first||paragraph('[Anote os objetivos, pontos principais e fontes da apresentação.]'))];
    const draftSections=type==='Resumo'?[
      ['Ideia central','[Identifique em uma frase a ideia central do material.]'],['Pontos principais','[Registre os argumentos ou achados essenciais, sem acrescentar informações novas.]'],['Síntese','[Resuma a conclusão do material e indique a fonte consultada.]']
    ]:type==='Informe ou relatório'?[
      ['Contexto e objetivo','[Explique o que o informe descreve e para quem.]'],['Observações e análise','[Organize os dados e delimite o que foi observado.]'],['Conclusão','[Registre os achados e, se necessário, os próximos passos.]']
    ]:type==='Monografia'?[
      ['Introdução','[Apresente o tema, a pergunta e o objetivo do trabalho.]'],['Referencial teórico','[Descreva os conceitos e cite somente fontes que realmente consultou.]'],['Metodologia','[Descreva como pesquisou e selecionou o material.]'],['Desenvolvimento','[Organize os argumentos e evidências em tópicos.]'],['Conclusão','[Retome o objetivo e destaque o que foi possível concluir.]']
    ]:[
      ['Introdução','[Apresente o tema e o objetivo do trabalho.]'],['Desenvolvimento','[Explique os pontos principais e indique as fontes que você consultou.]'],['Conclusão','[Sintetize o que o trabalho mostra.]']
    ];
    return draftSections.map(([title,txt],i)=>section(title,i===0&&first?first:paragraph(txt)));
  }
  function slides({type,amount,draft,title,authors,teacher}, factory){
    if(!isSlides(type))return [factory('cover')];
    const points=splitLines(draft);
    const labels=['Objetivo','Contexto','Pontos principais','Resultados ou discussão','Próximos passos'];
    const deck=[{...factory('cover'),heading:title,students:authors,professor:teacher}];
    for(let i=0;i<count(type,amount)-2;i++){
      const point=points[i];
      deck.push({...factory('content'),heading:labels[i]||('Tópico '+(i+1)),body:point?point.slice(0,380):'[Adicione o ponto principal deste slide.]'});
    }
    deck.push({...factory('conclusion'),heading:'Fechamento',body:'[Sintetize a apresentação e indique as fontes usadas.]'});
    return deck;
  }
  function announce(kind){
    const title=kind==='account'?'Conta Monofy':'Créditos';
    const copy=kind==='account'?'O login não está disponível nesta versão. Você pode continuar criando sem conta; seus trabalhos ficam neste aparelho.':'A compra de créditos ainda não está disponível. Você pode usar a criação manual e todos os modelos sem comprar créditos.';
    const d=document.createElement('dialog');
    d.className='mw mh-info';d.setAttribute('aria-label',title);
    const h=document.createElement('h2'), p=document.createElement('p'), b=document.createElement('button');
    h.textContent=title;p.textContent=copy;b.type='button';b.textContent='Entendi';b.className='mw-primary';
    d.append(h,p,b);document.body.append(d);
    const focus=document.activeElement;
    b.addEventListener('click',()=>d.close());
    d.addEventListener('close',()=>{d.remove();focus?.focus();},{once:true});
    d.showModal();
  }
  window.monofyProjectHome={bindWizard,unit,isSlides,count,sections,slides,announce};
})();
