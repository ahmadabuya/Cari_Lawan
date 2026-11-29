const competitionLabels={SPARING:'Sparing',TROFEO:'Trofeo',FOURFEO:'Fourfeo',TWELVE:'Turnamen 12 tim',CUSTOM:'Turnamen'};
function participantForm(area,card,manual){
 const form=el('form','','participantForm');
 const title=el('h3',manual?'Tambah Tim Manual':'Daftarkan Tim Anda');
 form.append(title);
 const controls={};
 for(const [name,label,type,required] of [
 ['team','Nama tim','text',true],['phone','Nomor WhatsApp','tel',!manual],['logo','Logo tim (opsional)','file',false]]){
 const wrap=el('label',label),input=el('input');input.type=type;input.name=name;input.required=required;
 if(type==='file')input.accept='image/png,image/jpeg,image/webp';else input.maxLength=name==='team'?60:20;
 wrap.append(input);form.append(wrap);controls[name]=input;
 }
 const submit=el('button',manual?'Tambahkan Tim':'Kirim Pendaftaran');form.append(submit);
 form.onsubmit=async event=>{
 event.preventDefault();submit.disabled=true;
 const version=detailVersion;
 try{
 const logo=controls.logo.files[0]?await encodeLogo(controls.logo.files[0]):'';
 if(version===detailVersion)await act(manual?'addTeam':'register',{team:controls.team.value,phone:controls.phone.value,logo},submit);
 }catch(error){if(version===detailVersion)errorAt('detailError',error);}finally{submit.disabled=false;}
 };
 area.append(form);
}
function renderMultiTeam(card,data,area){
 const section=el('section','','multiTeam');
 section.append(el('h3',(competitionLabels[data.competition]||'Turnamen')+' · '+data.count+'/'+data.capacity+' tim'));
 const grid=el('div','','participantGrid');grid.append(teamTile(card.team,card.logo1));
 data.participants.forEach(t=>grid.append(teamTile(t.team,t.logo)));section.append(grid);
 if(data.owner){
 data.entries.forEach(t=>{
 const entry=el('div','','thread');entry.append(el('h3',t.team),el('p',t.phone||''),el('p',({PENDING:'Menunggu persetujuan',APPROVED:'Diterima',REJECTED:'Ditolak'})[t.status]));
 const actions=el('div','','actions');
 function action(label,name){
 const b=button(label,()=>{if(name==='removeTeam'&&!confirm('Keluarkan tim ini dan buka kembali slotnya?'))return;act(name,{entry:t.id},b);},'secondary');actions.append(b);
 }
 if(t.status==='PENDING'){action('Terima','approveTeam');action('Tolak','rejectTeam');}
 if(t.status==='APPROVED'){
 action('Keluarkan','removeTeam');
 const upload=el('input');upload.type='file';upload.accept='image/png,image/jpeg,image/webp';upload.setAttribute('aria-label','Ganti logo '+t.team);
 upload.onchange=async()=>{
 if(!upload.files[0])return;
 const version=detailVersion;upload.disabled=true;
 try{const logo=await encodeLogo(upload.files[0]);if(version===detailVersion)await act('teamLogo',{entry:t.id,logo},upload);}
 catch(error){if(version===detailVersion)errorAt('detailError',error);}finally{upload.disabled=false;}
 };entry.append(upload);
 }
 entry.append(actions);section.append(entry);
 });
 if(data.count<data.capacity)participantForm(section,card,true);
 }else{
 if(data.mine)section.append(el('p','Status tim Anda · '+({PENDING:'Menunggu persetujuan',APPROVED:'Diterima',REJECTED:'Ditolak'})[data.mine]));
 else if(data.count<data.capacity)participantForm(section,card,false);
 else section.append(el('p','Kuota peserta sudah penuh.'));
 }
 area.append(section);
}
