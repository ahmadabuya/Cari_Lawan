let tournamentCard=null,tournamentData=null;
function bracketDialog(){
 let dialog=$('tournamentDialog');
 if(!dialog){
 dialog=el('dialog');dialog.id='tournamentDialog';
 const head=el('div','','dialog-head'),title=el('h2','Bagan & Jadwal'),close=button('×',()=>dialog.close(),'secondary');close.setAttribute('aria-label','Tutup bagan');
 head.append(title,close);
 const body=el('div');body.id='tournamentBody';dialog.append(head,body);document.body.append(dialog);
 }
 return dialog;
}
async function openTournament(card){
 const dialog=bracketDialog();tournamentCard=card;
 $('tournamentBody').replaceChildren(el('p','Memuat bagan…'));
 if(!dialog.open)dialog.showModal();
 try{const data=await rpc('getCard',card.id);if(tournamentCard.id!==card.id)return;tournamentData=data;drawTournament(card,data);}
 catch(error){$('tournamentBody').replaceChildren(el('p',error.message,'error'));}
}
function drawTournament(card,data){
 const body=$('tournamentBody');body.replaceChildren();
 if(!data.tournament){
 if(!data.owner){body.append(el('p','Pemilik kartu belum membuat bagan.'));return;}
 body.append(el('p','Acak tim dan simpan jadwal pertandingan. Jam memakai WIB dan satu lapangan.'));
 const form=el('form'),inputs={};
 for(const [name,label,type,value]of[
 ['system','Sistem pertandingan','select',data.capacity<=4?'ROUNDROBIN':'KNOCKOUT'],
 ['mode','Pelaksanaan','select','DAY'],['startDate','Tanggal pelaksanaan pertama','date',card.date],
 ['startTime','Jam mulai setiap hari (WIB)','time','08:00'],['half','Durasi per babak (menit)','number','15'],
 ['breakTime','Istirahat antarbabak (menit)','number','5'],['gap','Jeda antarpertandingan (menit)','number','5'],
 ['rest','Istirahat minimum tim sebelum main lagi (menit)','number','15']]){
 const wrap=el('label',label),input=el(type==='select'?'select':'input');
 if(type==='select'){
 const opts=name==='system'?[['Sistem gugur','KNOCKOUT'],['Semua bertemu (maksimal 12 tim)','ROUNDROBIN']]:
 [['Selesai satu hari','DAY'],['Empat pekan, hari yang sama setiap minggu','MONTH']];
 opts.forEach(([label,value])=>input.append(new Option(label,value)));
 }else{input.type=type;input.required=true;if(type==='number'){input.min=name==='half'?1:0;input.max=120;input.step=1;}}
 input.value=value;inputs[name]=input;wrap.append(input);form.append(wrap);
 }
 const error=el('p','','error'),submit=el('button','Acak Tim & Simpan Jadwal');form.append(error,submit);body.append(form);
 form.onsubmit=async event=>{
 event.preventDefault();submit.disabled=true;error.textContent='';
 const record=Object.fromEntries(Object.entries(inputs).map(([key,input])=>[key,input.value]));
 try{await rpc('mutate','generateTournament',{id:card.id,...record});await openTournament(card);refresh();}
 catch(e){error.textContent=e.message;}finally{submit.disabled=false;}
 };return;
 }
 const t=data.tournament;
 body.append(el('p',(t.system==='KNOCKOUT'?'Sistem gugur':'Semua bertemu')+' · '+(t.mode==='DAY'?'Satu hari':'Empat pekan')+' · '+t.half+' × 2 menit + istirahat '+t.breakTime+' menit · WIB'));
 if(t.byes.length)body.append(el('p','Langsung lolos babak awal (bye) · '+t.byes.join(', ')));
 const bracket=el('div','','bracket');
 for(let round=1;round<=t.roundCount;round++){
 const column=el('section','','bracketRound');
 const remaining=t.roundCount-round;
 const title=t.system==='KNOCKOUT'?(remaining===0?'Final':remaining===1?'Semifinal':remaining===2?'Perempat final':'Babak '+round):'Ronde '+round;
 column.append(el('h3',title));
 t.fixtures.filter(m=>m.round===round).forEach(m=>{
 const game=el('div','','bracketGame');game.append(el('strong',m.id),el('p',m.a),el('small','VS'),el('p',m.b),
 el('small',m.start.split(' ')[0].split('-').reverse().join('/')+' · '+m.start.split(' ')[1]+'–'+m.end.split(' ')[1]+' WIB'));
 column.append(game);
 });bracket.append(column);
 }body.append(bracket);
 body.append(el('h3','Jadwal pertandingan'));
 const wrap=el('div','','scheduleWrap'),table=el('table'),head=el('tr');
 ['Laga','Babak','Tanggal','Jam WIB','Pertandingan'].forEach(v=>head.append(el('th',v)));table.append(head);
 t.fixtures.forEach(m=>{const row=el('tr');[m.id,String(m.round),m.start.split(' ')[0].split('-').reverse().join('/'),
 m.start.split(' ')[1]+'–'+m.end.split(' ')[1],m.a+' vs '+m.b].forEach(v=>row.append(el('td',v)));table.append(row);});wrap.append(table);body.append(wrap);
 if(data.owner){
 const clear=button('Hapus Bagan & Jadwal',async()=>{
 if(!confirm('Hapus bagan tersimpan? Setelah dihapus Anda dapat mengatur tim atau mengacak ulang.'))return;
 clear.disabled=true;try{await rpc('mutate','clearTournament',{id:card.id});await openTournament(card);refresh();}
 catch(error){body.append(el('p',error.message,'error'));}finally{clear.disabled=false;}
 },'secondary');body.append(clear);
 }
}
