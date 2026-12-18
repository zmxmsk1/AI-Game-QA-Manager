const STORAGE_KEY = 'nexqa-data-v1';
const seed = {
  tests: [
    {key:'TC-0001',title:'타이틀 화면 진입',category:'UI',result:'PASS',prerequisite:'게임 클라이언트 실행',steps:'1. 클라이언트를 실행한다.\n2. 타이틀 화면 진입을 확인한다.',expected:'타이틀 화면과 시작 버튼이 정상 표시된다.',actual:'정상 표시됨',updated:'2026-12-18T09:10:00'},
    {key:'TC-0002',title:'싱글 플레이 시작',category:'Gameplay',result:'PASS',prerequisite:'타이틀 화면 진입',steps:'1. 싱글 플레이를 선택한다.\n2. 입장 화면을 확인한다.',expected:'로비가 정상 생성되고 입장한다.',actual:'로비 생성 및 입장 성공',updated:'2026-12-18T09:30:00'},
    {key:'TC-0003',title:'장비 인벤토리 장착',category:'Inventory',result:'FAIL',prerequisite:'캐릭터 로비 진입',steps:'1. 인벤토리를 연다.\n2. 희귀 장비를 장착한다.',expected:'장비가 캐릭터에 장착되고 능력치가 갱신된다.',actual:'선택 후 장착 상태가 갱신되지 않음',updated:'2026-12-18T10:05:00'},
    {key:'TC-0004',title:'네트워크 재접속',category:'Network',result:'PASS',prerequisite:'멀티플레이 세션 중',steps:'1. 네트워크 연결을 끊는다.\n2. 재접속한다.',expected:'재접속 화면 후 세션 복구 안내가 표시된다.',actual:'재접속 및 복구 안내 정상',updated:'2026-12-18T10:20:00'},
    {key:'TC-0005',title:'옵션 사운드 음량 조절',category:'Settings',result:'N/A',prerequisite:'옵션 메뉴 진입',steps:'1. 마스터 음량을 조절한다.',expected:'음량이 즉시 반영된다.',actual:'현재 빌드에서 옵션 기능 미구현',updated:'2026-12-18T10:35:00'},
    {key:'TC-0006',title:'결과 화면 순위 표시',category:'UI',result:'FAIL',prerequisite:'매치 종료',steps:'1. 매치를 종료한다.\n2. 결과 화면을 확인한다.',expected:'참가자 순위와 점수가 표시된다.',actual:'일부 점수 데이터가 누락됨',updated:'2026-12-18T11:00:00'}
  ],
  bugs: [
    {key:'BUG-001',title:'인벤토리 장비 미장착',condition:'로비에서 희귀 장비를 빠르게 더블 클릭',occurrence:'장착 상태 아이콘은 갱신되나 능력치가 기존 값으로 유지됨',severity:'Major',status:'In Progress'},
    {key:'BUG-002',title:'결과 화면 점수 누락',condition:'4인 매치 종료 후 결과 화면 진입',occurrence:'일부 참가자의 킬 수와 점수가 공란으로 표시됨',severity:'Critical',status:'Open'},
    {key:'BUG-003',title:'사운드 설정 미반영',condition:'특정 언어 설정 상태에서 마스터 음량 조절',occurrence:'음량 슬라이더는 이동하나 실제 사운드가 변경되지 않음',severity:'Minor',status:'Resolved'}
  ]
};

let data = loadData();
let chart;

function loadData(){
  try{
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if(stored && Array.isArray(stored.tests) && Array.isArray(stored.bugs)) return stored;
  }catch(e){ console.warn('저장 데이터를 읽지 못했습니다.',e); }
  return structuredClone(seed);
}
function saveData(){ localStorage.setItem(STORAGE_KEY,JSON.stringify(data)); }
function escapeHtml(value=''){
  return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function nextTestId(){
  const nums=data.tests.map(t=>Number(String(t.key).match(/\d+$/)?.[0]||0));
  return `TC-${String(Math.max(0,...nums)+1).padStart(4,'0')}`;
}
function nextBugId(){
  const nums=data.bugs.map(b=>Number(String(b.key).match(/\d+$/)?.[0]||0));
  return `BUG-${String(Math.max(0,...nums)+1).padStart(3,'0')}`;
}

function setView(name){
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===`${name}View`));
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
  const titles={dashboard:'대시보드',tests:'테스트 케이스',bugs:'버그 관리'};
  document.getElementById('pageTitle').textContent=titles[name];
  if(name==='dashboard') renderDashboard();
}

function renderDashboard(){
  const tests=data.tests;
  const counts={PASS:tests.filter(t=>t.result==='PASS').length,FAIL:tests.filter(t=>t.result==='FAIL').length,'N/A':tests.filter(t=>t.result==='N/A').length};
  const executed=counts.PASS+counts.FAIL;
  const rate=executed ? Math.round(counts.PASS/executed*100) : 0;
  document.getElementById('metricTotal').textContent=tests.length;
  document.getElementById('metricPass').textContent=counts.PASS;
  document.getElementById('metricFail').textContent=counts.FAIL;
  document.getElementById('metricNa').textContent=counts['N/A'];
  document.getElementById('metricPassSub').textContent=`${tests.length?Math.round(counts.PASS/tests.length*100):0}%`;
  document.getElementById('metricRate').textContent=`${rate}%`;
  document.getElementById('recentTests').innerHTML=[...tests].sort((a,b)=>new Date(b.updated||0)-new Date(a.updated||0)).slice(0,6).map(t=>`
    <div class="recent-item"><span class="badge ${t.result}">${t.result}</span><div><strong>${escapeHtml(t.key)}</strong><p>${escapeHtml(t.title)}</p></div><span class="muted">${escapeHtml(String(t.category))}</span></div>`).join('')||'<p class="muted">최근 내역이 없습니다.</p>';
  renderChart(counts);
}

function renderChart(counts){
  const canvas=document.getElementById('resultChart');
  if(chart){chart.destroy();chart=null;}
  if(typeof Chart==='undefined'){
    canvas.style.display='none';
    let fallback=document.getElementById('chartFallback');
    if(!fallback){
      fallback=document.createElement('div');
      fallback.id='chartFallback';
      fallback.style.cssText='height:100%;display:grid;place-items:center;color:#8994a8';
      fallback.textContent='Chart.js를 불러올 수 없습니다. 네트워크 또는 CDN을 확인하세요.';
      canvas.parentElement.appendChild(fallback);
    }
    return;
  }
  const fallback=document.getElementById('chartFallback');
  if(fallback) fallback.remove();
  canvas.style.display='block';
  chart=new Chart(canvas,{type:'doughnut',data:{labels:['PASS','FAIL','N/A'],datasets:[{data:[counts.PASS,counts.FAIL,counts['N/A']],backgroundColor:['#38d399','#ff5c72','#f7c948'],borderColor:'#111827',borderWidth:5}]},options:{responsive:true,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{position:'bottom',labels:{color:'#aab4c7',boxWidth:10,padding:18}},tooltip:{callbacks:{label:c=>` ${c.label}: ${c.raw}`}}}}});
}

function categoryOptions(){
  const categories=[...new Set(data.tests.map(t=>t.category).filter(Boolean))].sort();
  const selected=document.getElementById('categoryFilter').value;
  document.getElementById('categoryFilter').innerHTML='<option value="">전체 분류</option>'+categories.map(c=>`<option>${escapeHtml(c)}</option>`).join('');
  document.getElementById('categoryFilter').value=categories.includes(selected)?selected:'';
  document.getElementById('categoryList').innerHTML=categories.map(c=>`<option value="${escapeHtml(c)}">`).join('');
}
function renderTests(){
  const search=document.getElementById('testSearch').value.trim().toLowerCase();
  const result=document.getElementById('resultFilter').value;
  const category=document.getElementById('categoryFilter').value;
  const filtered=data.tests.filter(t=>(!search||t.key.toLowerCase().includes(search)||t.title.toLowerCase().includes(search))&&(!result||t.result===result)&&(!category||t.category===category));
  document.getElementById('testTable').innerHTML=filtered.map(t=>`
    <tr><td>${escapeHtml(t.key)}</td><td><strong>${escapeHtml(t.title)}</strong></td><td>${escapeHtml(t.category)}</td><td><span class="badge ${t.result}">${escapeHtml(t.result)}</span></td><td>${escapeHtml(formatDate(t.updated))}</td><td><div class="table-actions"><button data-edit-test="${escapeHtml(t.key)}" title="수정">✎</button><button data-delete-test="${escapeHtml(t.key)}" title="삭제">🗑</button></div></td></tr>`).join('')||'<tr><td colspan="6">조건에 맞는 테스트 케이스가 없습니다.</td></tr>';
  categoryOptions();
}
function formatDate(value){ if(!value)return '-'; const d=new Date(value); return Number.isNaN(d.getTime())?'-':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

function openTest(key){
  const test=key?data.tests.find(t=>t.key===key):null;
  document.getElementById('testModalTitle').textContent=test?'테스트 수정':'테스트 추가';
  document.getElementById('testKey').value=test?.key||'';
  document.getElementById('testTitle').value=test?.title||'';
  document.getElementById('testCategory').value=test?.category||'';
  document.getElementById('testResult').value=test?.result||'PASS';
  document.getElementById('testPrerequisite').value=test?.prerequisite||'';
  document.getElementById('testSteps').value=test?.steps||'';
  document.getElementById('testExpected').value=test?.expected||'';
  document.getElementById('testActual').value=test?.actual||'';
  document.getElementById('testModal').showModal();
}
function renderBugs(){
  document.getElementById('bugGrid').innerHTML=data.bugs.map(b=>`
    <article class="bug-card"><div class="bug-card-head"><div><span class="severity ${b.severity}">${escapeHtml(b.severity)}</span><h3>${escapeHtml(b.title)}</h3></div><strong>${escapeHtml(b.key)}</strong></div>
      <label>발생 조건</label><p>${escapeHtml(b.condition)}</p><label>실제 발생 현상</label><p>${escapeHtml(b.occurrence)}</p>
      <p><span class="badge">${escapeHtml(b.status)}</span></p><div class="bug-card-actions"><button class="btn secondary" data-edit-bug="${escapeHtml(b.key)}">수정</button><button class="btn secondary" data-delete-bug="${escapeHtml(b.key)}">삭제</button></div></article>`).join('')||'<p>등록된 버그가 없습니다.</p>';
}
function openBug(key){
  const bug=key?data.bugs.find(b=>b.key===key):null;
  document.getElementById('bugModalTitle').textContent=bug?'버그 수정':'버그 등록';
  document.getElementById('bugKey').value=bug?.key||'';
  document.getElementById('bugTitle').value=bug?.title||'';
  document.getElementById('bugCondition').value=bug?.condition||'';
  document.getElementById('bugOccurrence').value=bug?.occurrence||'';
  document.getElementById('bugSeverity').value=bug?.severity||'Major';
  document.getElementById('bugStatus').value=bug?.status||'Open';
  document.getElementById('bugModal').showModal();
}

function csvValue(value){ const text=String(value??''); return `"${text.replace(/"/g,'""').replace(/\r?\n/g,' ')}"`; }
function exportCsv(){
  const testRows=[['Type','ID','Title','Category','Result','Prerequisite','Steps','Expected','Actual','Severity','Status','Updated']];
  data.tests.forEach(t=>testRows.push(['Test',t.key,t.title,t.category,t.result,t.prerequisite,t.steps,t.expected,t.actual,'','',t.updated]));
  data.bugs.forEach(b=>testRows.push(['Bug',b.key,b.title,'','','','',b.occurrence,b.occurrence,b.severity,b.status,'']));
  const csv='\uFEFF'+testRows.map(r=>r.map(csvValue).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=`nexqa-export-${new Date().toISOString().slice(0,10)}.csv`;a.click();URL.revokeObjectURL(url);
}

document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
document.getElementById('addTest').addEventListener('click',()=>openTest());
document.getElementById('addBug').addEventListener('click',()=>openBug());
document.getElementById('exportCsv').addEventListener('click',exportCsv);
document.getElementById('resetData').addEventListener('click',()=>{if(confirm('샘플 데이터를 복원하시겠습니까? 현재 데이터가 교체됩니다.')){data=structuredClone(seed);saveData();renderAll();}});
['testSearch','resultFilter','categoryFilter'].forEach(id=>document.getElementById(id).addEventListener(id==='testSearch'?'input':'change',renderTests));
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>document.getElementById(b.dataset.close).close()));
document.getElementById('testForm').addEventListener('submit',e=>{
  e.preventDefault();
  const key=document.getElementById('testKey').value;
  const test={key:key||nextTestId(),title:document.getElementById('testTitle').value.trim(),category:document.getElementById('testCategory').value.trim(),result:document.getElementById('testResult').value,prerequisite:document.getElementById('testPrerequisite').value.trim(),steps:document.getElementById('testSteps').value.trim(),expected:document.getElementById('testExpected').value.trim(),actual:document.getElementById('testActual').value.trim(),updated:new Date().toISOString()};
  if(key){data.tests[data.tests.findIndex(t=>t.key===key)]=test}else data.tests.push(test);
  saveData();document.getElementById('testModal').close();renderAll();
});
document.getElementById('bugForm').addEventListener('submit',e=>{
  e.preventDefault();
  const key=document.getElementById('bugKey').value;
  const bug={key:key||nextBugId(),title:document.getElementById('bugTitle').value.trim(),condition:document.getElementById('bugCondition').value.trim(),occurrence:document.getElementById('bugOccurrence').value.trim(),severity:document.getElementById('bugSeverity').value,status:document.getElementById('bugStatus').value};
  if(key){data.bugs[data.bugs.findIndex(b=>b.key===key)]=bug}else data.bugs.push(bug);
  saveData();document.getElementById('bugModal').close();renderAll();
});
document.getElementById('testTable').addEventListener('click',e=>{
  const edit=e.target.closest('[data-edit-test]'),remove=e.target.closest('[data-delete-test]');
  if(edit)openTest(edit.dataset.editTest);
  if(remove&&confirm(`${remove.dataset.deleteTest}를 삭제하시겠습니까?`)){data.tests=data.tests.filter(t=>t.key!==remove.dataset.deleteTest);saveData();renderAll();}
});
document.getElementById('bugGrid').addEventListener('click',e=>{
  const edit=e.target.closest('[data-edit-bug]'),remove=e.target.closest('[data-delete-bug]');
  if(edit)openBug(edit.dataset.editBug);
  if(remove&&confirm(`${remove.dataset.deleteBug}를 삭제하시겠습니까?`)){data.bugs=data.bugs.filter(b=>b.key!==remove.dataset.deleteBug);saveData();renderAll();}
});
function renderAll(){saveData();categoryOptions();renderDashboard();renderTests();renderBugs();}
renderAll();
