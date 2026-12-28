'use strict';
const $ = id => document.getElementById(id);
const all = query => Array.from(document.querySelectorAll(query));
let which=0, frame=1;
const taskIds=['pick-place','drawer-close','peg-insert-side','push','reach','door-open','drawer-open','button-press-topdown','window-open','window-close'];
const names=['Pick and place','Close drawer','Peg insertion','Push','Reach','Open door','Open drawer','Button press','Open window','Close window'];
// Each caption describes only the four selected frames in Figure F.2.
const describe=[
 'the fingers straddle the red cylinder. CPR gives this moment more weight than the final placement near the blue target',
 'the drawer is still open. XTD has already risen above its starting value, then falls as the drawer slides shut',
 'the gripper is over the green peg. XTD is highest here among the four frames, before the peg reaches the socket',
 'the gripper lines up behind the cylinder. By the time it reaches the green target, XTD has fallen to less than a quarter of this value',
 'the gripper is moving toward the red target. The cylinder on the table stays in place throughout this reach',
 'the fingers meet the handle. The door has barely moved, but XTD is already higher than in the frame with the door wide open',
 'the fingers line up with the white handle. Five steps later the drawer has started to open and XTD has dropped sharply',
 'the gripper is still beside the red button. XTD falls as the fingers move over it and press it down',
 'the gripper approaches the handle. The largest XTD in these four frames occurs before the window slides open',
 'the fingers reach the handle. Most of the slide happens after the highest XTD shown here'
];
const stages=['Start','High XTD','After peak','Success'];
const taskName=()=>names[which];
const data=()=>window.trajectories[taskIds[which]];
const frameUrl = file => 'assets/frames/' + file;
function renderTask(){
 $('task').value=String(which);
 const frames=data();
 $('frames').innerHTML=frames.map((point,i)=>
  '<button class="frame '+(i===1?'high':'')+'" data-stage="'+i+'" aria-haspopup="dialog" aria-label="Enlarge '+taskName()+' · '+stages[i]+' · step '+point.t+' · XTD '+point.x.toFixed(2)+'">'+
  '<span class="shot"><img src="'+frameUrl(point.file)+'" alt="" width="300" height="300"></span>'+
  '<span class="caption"><strong>Step '+point.t+'</strong><small>XTD '+point.x.toFixed(2)+'</small></span></button>').join('');
 const point=frames[1];
 $('taskNumber').textContent=(which+1)+' of '+taskIds.length;
 $('insight').innerHTML='At <strong>step '+point.t+'</strong>, '+describe[which]+'.';
}
function renderZoom(){
 const point=data()[frame];
 $('zoomTitle').textContent=taskName()+' / '+stages[frame];
 $('zoomImg').src=frameUrl(point.file);
 $('zoomImg').alt=$('zoomTitle').textContent;
 $('frameInfo').textContent=(frame+1)+' / 4 · t = '+point.t+' · XTD '+point.x.toFixed(2);
}
$('task').onchange=e=>{which=Number(e.target.value);renderTask()};
all('[data-dir]').forEach(b=>b.onclick=()=>{which=(which + Number(b.dataset.dir) + taskIds.length) % taskIds.length;renderTask()});
$('frames').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 frame=Number(b.dataset.stage);renderZoom();$('zoom').showModal()
};
function changeFrame(d){frame=(frame+d+4)%4;renderZoom()}
all('[data-frame]').forEach(b=>b.onclick=()=>changeFrame(Number(b.dataset.frame)));
$('zoom').onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();changeFrame(e.key==='ArrowLeft'?-1:1)}};
const video=document.querySelector('video');
$('watch').onclick=()=>{$('movie').showModal();video.play().catch(()=>{})};
$('movie').onclose=()=>{video.pause()};
all('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
 });
});
$('openCurves').onclick = event => {
 event.preventDefault();
 $('curveZoom').showModal();
 $('curveZoom').querySelector('.pan').scrollLeft=0;
};
const benchmarkButtons = all('#metrics button');
const cprScores = window.benchmark.find(([method]) => method === 'CPR');

function renderBenchmark(index) {
  const meanColumn = index * 2 + 1;
  const rows = window.benchmark
    .map(row => [row[0], row[meanColumn], row[meanColumn + 1]])
    .sort((a, b) => b[1] - a[1]);
  const [baseline, baselineMean] = rows.find(([method]) => method !== 'CPR');
  const margin = (cprScores[meanColumn] - baselineMean).toFixed(1);
  const label = benchmarkButtons[index].querySelector('span').textContent;

  benchmarkButtons.forEach((button, position) => {
    button.setAttribute('aria-pressed', String(position === index));
  });
  $('benchmark-title').textContent = `${label} comparison`;
  $('benchmark-lead').textContent = `CPR leads ${baseline}, the strongest baseline in this comparison, by ${margin} percentage points.`;
  $('benchmark-rows').innerHTML = rows.map(([method, mean, deviation]) => `
    <tr${method === 'CPR' ? ' class="is-cpr"' : ''}>
      <th scope="row">${method}</th>
      <td><span class="meter" aria-hidden="true"><span style="width: ${mean}%"></span></span></td>
      <td>${mean.toFixed(1)} ± ${deviation.toFixed(1)}%</td>
    </tr>
  `).join('');
}

benchmarkButtons.forEach((button, index) => {
  const score = `${cprScores[index * 2 + 1].toFixed(1)}%`;
  button.querySelector('strong').textContent = score;
  button.setAttribute('aria-label', `${button.querySelector('span').textContent}, CPR mean success ${score}`);
  button.addEventListener('click', () => renderBenchmark(index));
});
$('task').replaceChildren(...names.map((name,i)=>new Option(name,i)));
renderTask();
renderBenchmark(0);
$('benchmark-panel').hidden = false;
$('benchmark-fallback').hidden = true;
