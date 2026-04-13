// ─────────────────────────────────────────
// ARCHITECTURE INFO
// ─────────────────────────────────────────
const archInfoData = {
  input: {title:'Input Layer', color:'var(--accent)', text:'Receives raw pixel values. Shape: H×W×C. For a 32×32 RGB image = 3,072 total values. Values are normalized to [0,1]. This is the "retina" of the network — it just sees raw numbers.'},
  conv1: {title:'Convolutional Layer 1', color:'var(--accent2)', text:'32 learnable 3×3 filters slide over the input. Each produces a feature map detecting a specific pattern (edge, color gradient). Output: 30×30×32 = 28,800 activations. Detects low-level features like edges and corners.'},
  relu: {title:'ReLU Activation', color:'var(--green)', text:'Applies f(x) = max(0, x) element-wise to every activation. All negatives become 0. This introduces non-linearity without which the entire CNN would just be a linear transform. Fast, effective, prevents vanishing gradients.'},
  pool1: {title:'Max Pooling Layer 1', color:'var(--accent3)', text:'Slides a 2×2 window with stride=2 over feature maps, keeping only the maximum value in each window. Halves spatial dimensions: 30×30→15×15. Reduces computation and provides spatial translation invariance.'},
  conv2: {title:'Convolutional Layer 2', color:'var(--yellow)', text:'64 filters of size 3×3 applied to the pooled feature maps. Now detecting more complex patterns — curves, textures, simple shapes — by combining lower-level features. Output: 13×13×64.'},
  pool2: {title:'Max Pooling Layer 2', color:'var(--accent3)', text:'Second downsampling: 13×13→6×6 (approximately). Further reduces spatial size while retaining key activations. After this, we have rich abstract features at reduced resolution — ready for classification.'},
  flatten: {title:'Flatten Layer', color:'var(--accent)', text:'Reshapes the 3D tensor (e.g., 6×6×64 = 2,304 values) into a 1D vector. No learnable parameters. This bridges the spatial feature extraction (convolutional layers) with the classification head (fully connected layers).'},
  fc: {title:'Fully Connected Layers', color:'var(--accent2)', text:'Dense layers: every neuron connects to all neurons in the previous layer. FC1: 2304→512 neurons (1,179,648 weights!). FC2: 512→256. Learns complex decision boundaries by combining all spatial features. Dropout applied here for regularization.'},
  output: {title:'Output Layer (Softmax)', color:'var(--green)', text:'Final layer with 10 neurons (one per class). Softmax converts raw scores (logits) to probabilities summing to 1. The class with highest probability is the prediction. Cross-entropy loss computed here during training.'}
};
function showArchInfo(key){
  const d = archInfoData[key];
  const el = document.getElementById('archInfo');
  el.innerHTML = `<strong style="color:${d.color};">${d.title}:</strong> ${d.text}`;
  el.classList.add('active');
}

// ─────────────────────────────────────────
// INPUT MATRIX + KERNEL
// ─────────────────────────────────────────
const inputData = [
  [1,1,1,0,0],
  [0,1,1,1,0],
  [0,0,1,1,1],
  [0,0,1,1,0],
  [0,1,1,0,0]
];
const kernelPresets = {
  edge_h: [[-1,-1,-1],[0,0,0],[1,1,1]],
  edge_v: [[-1,0,1],[-1,0,1],[-1,0,1]],
  sharpen: [[0,-1,0],[-1,5,-1],[0,-1,0]],
  blur: [[1,1,1],[1,1,1],[1,1,1]],
  custom: [[1,0,-1],[1,0,-1],[1,0,-1]]
};
let currentKernel = kernelPresets.edge_h.map(r=>[...r]);
let convStepIndex = 0;

function initInputGrid(){
  const g = document.getElementById('inputGrid');
  g.innerHTML = '';
  for(let r=0;r<5;r++) for(let c=0;c<5;c++){
    const d = document.createElement('div');
    d.className='pixel-cell';
    d.id=`ic_${r}_${c}`;
    const v = inputData[r][c];
    d.textContent = v;
    d.style.background = v>0 ? `rgba(0,229,255,${v*0.4})` : 'var(--bg3)';
    d.style.color = v>0 ? 'var(--accent)' : 'var(--text3)';
    d.onclick = ()=>{ inputData[r][c] = inputData[r][c]===0?1:0; initInputGrid(); resetDemo(); };
    g.appendChild(d);
  }
}

function initKernelGrid(){
  const g = document.getElementById('kernelGrid');
  g.innerHTML = '';
  for(let r=0;r<3;r++) for(let c=0;c<3;c++){
    const d = document.createElement('div');
    d.className='kernel-cell';
    const inp = document.createElement('input');
    inp.type='number';inp.value=currentKernel[r][c];inp.step='1';
    inp.onchange = e=>{ currentKernel[r][c]=parseInt(e.target.value)||0; resetDemo(); };
    d.appendChild(inp);
    g.appendChild(d);
  }
}

function getKernelValues(){
  const inputs = document.querySelectorAll('#kernelGrid input');
  let k=[];
  for(let r=0;r<3;r++){ k.push([]); for(let c=0;c<3;c++) k[r].push(parseFloat(inputs[r*3+c].value)||0); }
  return k;
}

// ── NAV & VIEWS ──
function showView(id){
  ['learnView','helpView','devView'].forEach(v => {
    const el = document.getElementById(v);
    if(el) el.classList.remove('active');
  });
  const target = document.getElementById(id);
  if(target){ target.classList.add('active'); window.scrollTo(0,0); }
}
function showHome(){
  ['learnView','helpView','devView'].forEach(v => {
    const el = document.getElementById(v);
    if(el) el.classList.remove('active');
  });
  window.scrollTo(0,0);
}
function hideView(id){
  const el = document.getElementById(id);
  if(el) el.classList.remove('active');
}
function toggleLearnMenu(){} // kept to avoid stray references
function closeMenus(){}
function openModal(id){
  const el = document.getElementById(id);
  if(el) el.classList.add('open');
}
function closeModal(id){
  const el = document.getElementById(id);
  if(el) el.classList.remove('open');
}
function toggleFaq(el){
  el.parentElement.classList.toggle('open');
}
function loadLearnVideo(id, card){
  document.getElementById('learnVideoFrame').src = 'https://www.youtube.com/embed/' + id;
  document.querySelectorAll('#learnView .video-card').forEach(c => c.classList.remove('active-vid'));
  card.classList.add('active-vid');
}

document.addEventListener('DOMContentLoaded',()=>{
  initInputGrid(); initKernelGrid(); initOutputVis(); initConvAnim();
  initPoolingStep(); drawReLUChart(); drawLossChart(); initManualGrid();
  initConfBars(); initFCNetwork(); initConvInputGrid(); loadQuiz();
  drawInputVizCanvas();
});

document.getElementById('kernelPreset').addEventListener('change',e=>{
  const p = e.target.value;
  if(p!=='custom'){
    currentKernel = kernelPresets[p].map(r=>[...r]);
    initKernelGrid(); resetDemo();
  }
});

// ─────────────────────────────────────────
// CONVOLUTION DEMO
// ─────────────────────────────────────────
let featureMap = [];
let convRunning=false;

function computeFullConv(){
  const k = getKernelValues();
  const stride = parseInt(document.getElementById('strideSelect').value);
  const outSize = Math.floor((5-3)/stride)+1;
  const fm = [];
  for(let r=0;r<outSize;r++){ fm.push([]); for(let c=0;c<outSize;c++){
    let sum=0;
    for(let kr=0;kr<3;kr++) for(let kc=0;kc<3;kc++) sum+=inputData[r*stride+kr][c*stride+kc]*k[kr][kc];
    fm[r].push(sum);
  }}
  return {fm,outSize,stride};
}

function initOutputVis(){
  const {fm,outSize} = computeFullConv();
  featureMap = fm;
  const v1 = document.getElementById('outputInputVis');
  v1.innerHTML='';
  const g=document.createElement('div');
  g.className='feature-map';g.style.gridTemplateColumns=`repeat(5,32px)`;
  for(let r=0;r<5;r++) for(let c=0;c<5;c++){
    const d=document.createElement('div');d.className='fm-cell';
    const v=inputData[r][c];
    d.style.background=v?`rgba(0,229,255,${v*0.5})`:'var(--bg3)';
    d.textContent=v;
    g.appendChild(d);
  }
  v1.appendChild(g);

  const v2 = document.getElementById('featureMapVis');
  v2.innerHTML='';
  const g2=document.createElement('div');
  g2.className='feature-map';g2.style.gridTemplateColumns=`repeat(${outSize},32px)`;
  const maxV=Math.max(...fm.flat().map(Math.abs))||1;
  for(let r=0;r<outSize;r++) for(let c=0;c<outSize;c++){
    const d=document.createElement('div');d.className='fm-cell';
    const v=fm[r][c];const norm=Math.abs(v)/maxV;
    d.style.background=v>0?`rgba(0,229,255,${norm*0.7})`:`rgba(255,107,53,${norm*0.7})`;
    d.style.color=v>0?'var(--accent)':'var(--accent2)';
    d.textContent=Math.round(v);
    g2.appendChild(d);
  }
  v2.appendChild(g2);

  // relu map
  document.getElementById('reluRow').style.display='flex';
  const v3=document.getElementById('reluMapVis');v3.innerHTML='';
  const g3=document.createElement('div');
  g3.className='feature-map';g3.style.gridTemplateColumns=`repeat(${outSize},32px)`;
  for(let r=0;r<outSize;r++) for(let c=0;c<outSize;c++){
    const d=document.createElement('div');d.className='fm-cell computed';
    const v=Math.max(0,fm[r][c]);const norm=v/maxV;
    d.style.background=`rgba(0,255,157,${norm*0.6})`;
    d.style.color='var(--green)';
    d.textContent=Math.round(v);
    g3.appendChild(d);
  }
  v3.appendChild(g3);
}

function runFullConvolution(){
  const k = getKernelValues();
  const stride=parseInt(document.getElementById('strideSelect').value);
  const outSize=Math.floor((5-3)/stride)+1;
  const log=document.getElementById('calcLog');log.innerHTML='';
  let delay=0;
  for(let r=0;r<outSize;r++) for(let c=0;c<outSize;c++){
    const rr=r,cc=c;
    setTimeout(()=>{
      highlightRegion(rr,cc,stride);
      let sum=0,expr='';
      for(let kr=0;kr<3;kr++) for(let kc=0;kc<3;kc++){
        const iv=inputData[rr*stride+kr][cc*stride+kc],kv=k[kr][kc];
        sum+=iv*kv;
        expr+=`(${iv}×${kv})${(kr==2&&kc==2)?'':' + '}`;
      }
      const logLine=document.createElement('div');
      logLine.className='calc-step';
      logLine.innerHTML=`<span class="highlight">FM[${rr}][${cc}]</span> = ${expr} = <span class="result">${Math.round(sum)}</span>`;
      log.appendChild(logLine);log.scrollTop=log.scrollHeight;
      initOutputVis();
    },delay);
    delay+=120;
  }
  setTimeout(()=>{clearHighlight();},delay+200);
}

let stepR=0,stepC=0;
function stepConvolution(){
  const stride=parseInt(document.getElementById('strideSelect').value);
  const outSize=Math.floor((5-3)/stride)+1;
  if(stepR>=outSize){stepR=0;stepC=0;clearHighlight();document.getElementById('calcLog').innerHTML='<span style="color:var(--green);">✓ Convolution complete!</span>';return;}
  const k=getKernelValues();
  highlightRegion(stepR,stepC,stride);
  let sum=0,expr='';
  for(let kr=0;kr<3;kr++) for(let kc=0;kc<3;kc++){
    const iv=inputData[stepR*stride+kr][stepC*stride+kc],kv=k[kr][kc];
    sum+=iv*kv;expr+=`(${iv}×${kv})${(kr==2&&kc==2)?'':', '}`;
  }
  const log=document.getElementById('calcLog');
  const logLine=document.createElement('div');logLine.className='calc-step';
  logLine.innerHTML=`<span class="highlight">FM[${stepR}][${stepC}]</span> = ${expr} = <span class="result">${Math.round(sum)}</span>`;
  log.appendChild(logLine);log.scrollTop=log.scrollHeight;
  stepC++;
  if(stepC>=outSize){stepC=0;stepR++;}
  initOutputVis();
}

function highlightRegion(r,c,stride){
  clearHighlight();
  for(let kr=0;kr<3;kr++) for(let kc=0;kc<3;kc++){
    const el=document.getElementById(`ic_${r*stride+kr}_${c*stride+kc}`);
    if(el) el.classList.add('highlighted');
  }
}
function clearHighlight(){
  document.querySelectorAll('.pixel-cell').forEach(e=>e.classList.remove('highlighted'));
}
function resetDemo(){initInputGrid();initOutputVis();stepR=0;stepC=0;clearHighlight();document.getElementById('calcLog').innerHTML='<span style="color:var(--text3);">Waiting for computation...</span>';}

// ─────────────────────────────────────────
// STEP TABS
// ─────────────────────────────────────────
const stepTabs = document.querySelectorAll('.step-tab');
function showStep(i){
  document.querySelectorAll('.step-content').forEach(e=>e.classList.remove('active'));
  stepTabs.forEach(e=>e.classList.remove('active'));
  document.getElementById('step'+i).classList.add('active');
  stepTabs[i].classList.add('active');
  if(i===6) drawLossChart();
  if(i===2) drawReLUChart();
}

// ─────────────────────────────────────────
// CONV ANIMATION (stepwise section)
// ─────────────────────────────────────────
const animInput6 = [
  [1,1,1,0,0,0],[0,1,1,1,0,0],[0,0,1,1,1,0],[0,0,0,1,1,1],[0,0,0,1,1,0],[0,0,1,1,0,0]
];
const animKernel3 = [[1,0,-1],[1,0,-1],[1,0,-1]];
let convAnimStep=0,convAnimTimer=null;

function initConvAnim(){
  const ig=document.getElementById('convInputGrid');ig.innerHTML='';
  for(let r=0;r<6;r++) for(let c=0;c<6;c++){
    const d=document.createElement('div');d.className='fm-cell';d.id=`cig_${r}_${c}`;
    const v=animInput6[r][c];
    d.style.background=v?`rgba(0,229,255,0.3)`:'var(--bg3)';d.style.borderRadius='3px';
    d.style.border=`1px solid rgba(0,229,255,0.1)`;d.style.fontSize='0.65rem';d.style.color='var(--text2)';
    d.textContent=v;d.style.width='32px';d.style.height='32px';
    ig.appendChild(d);
  }
  const kg=document.getElementById('convKernelGrid');kg.innerHTML='';
  for(let r=0;r<3;r++) for(let c=0;c<3;c++){
    const d=document.createElement('div');d.className='fm-cell';
    const v=animKernel3[r][c];
    d.style.background=v>0?'rgba(168,85,247,0.2)':v<0?'rgba(255,107,53,0.2)':'var(--bg3)';
    d.style.border='1px solid rgba(168,85,247,0.3)';d.style.borderRadius='3px';
    d.style.fontSize='0.65rem';d.style.color='var(--accent3)';d.style.width='32px';d.style.height='32px';
    d.textContent=v;ig.appendChild(d);
    kg.appendChild(d);
  }
  const og=document.getElementById('convOutputGrid');og.innerHTML='';
  for(let r=0;r<4;r++) for(let c=0;c<4;c++){
    const d=document.createElement('div');d.className='fm-cell';d.id=`cog_${r}_${c}`;
    d.style.background='var(--bg3)';d.style.borderRadius='3px';d.style.border='1px solid rgba(255,255,255,0.05)';
    d.style.fontSize='0.65rem';d.style.width='32px';d.style.height='32px';d.textContent='?';d.style.color='var(--text3)';
    og.appendChild(d);
  }
  updateSlidingWindow(-1,-1);
}
function initConvInputGrid(){initConvAnim();}

function updateSlidingWindow(row,col){
  const sw=document.getElementById('slidingWindow');
  if(row<0){sw.style.opacity='0';return;}
  const cellSize=34;// 32px+2gap
  sw.style.opacity='1';
  sw.style.top=(row*cellSize)+'px';sw.style.left=(col*cellSize)+'px';
  sw.style.width=(3*cellSize-2)+'px';sw.style.height=(3*cellSize-2)+'px';
}

function animateConv(){
  if(convAnimTimer) clearInterval(convAnimTimer);
  convAnimStep=0;
  convAnimTimer=setInterval(()=>{
    const r=Math.floor(convAnimStep/4),c=convAnimStep%4;
    if(convAnimStep>=16){clearInterval(convAnimTimer);updateSlidingWindow(-1,-1);return;}
    // highlight input cells
    for(let i=0;i<6;i++) for(let j=0;j<6;j++){
      const el=document.getElementById(`cig_${i}_${j}`);
      if(el){el.style.background=animInput6[i][j]?'rgba(0,229,255,0.3)':'var(--bg3)';}
    }
    for(let kr=0;kr<3;kr++) for(let kc=0;kc<3;kc++){
      const el=document.getElementById(`cig_${r+kr}_${c+kc}`);
      if(el) el.style.background='rgba(255,107,53,0.4)';
    }
    updateSlidingWindow(r,c);
    let sum=0;
    for(let kr=0;kr<3;kr++) for(let kc=0;kc<3;kc++) sum+=animInput6[r+kr][c+kc]*animKernel3[kr][kc];
    const out=document.getElementById(`cog_${r}_${c}`);
    if(out){
      out.textContent=sum;
      out.style.background=sum>0?'rgba(0,229,255,0.4)':sum<0?'rgba(255,107,53,0.4)':'var(--bg3)';
      out.style.color=sum>0?'var(--accent)':sum<0?'var(--accent2)':'var(--text3)';
      out.style.border=`1px solid ${sum>0?'rgba(0,229,255,0.5)':'rgba(255,107,53,0.4)'}`;
    }
    convAnimStep++;
  },350);
}
function resetConvAnim(){if(convAnimTimer)clearInterval(convAnimTimer);convAnimStep=0;initConvAnim();}

// ─────────────────────────────────────────
// POOLING
// ─────────────────────────────────────────
const poolInput = [[1,1,5,6],[2,4,8,2],[3,2,1,0],[1,2,3,4]];
function initPoolingStep(){
  const g=document.getElementById('poolInputGrid');g.innerHTML='';
  for(let r=0;r<4;r++) for(let c=0;c<4;c++){
    const d=document.createElement('div');d.className='fm-cell';d.id=`pi_${r}_${c}`;
    const v=poolInput[r][c];const m=Math.max(...poolInput.flat());
    d.style.background=`rgba(168,85,247,${v/m*0.6})`;
    d.style.border='1px solid rgba(168,85,247,0.2)';d.style.borderRadius='3px';
    d.style.width='40px';d.style.height='40px';d.style.fontSize='0.8rem';d.style.color='var(--accent3)';
    d.textContent=v;g.appendChild(d);
  }
  const og=document.getElementById('poolOutputGrid');og.innerHTML='';
  for(let r=0;r<2;r++) for(let c=0;c<2;c++){
    const d=document.createElement('div');d.className='fm-cell';d.id=`po_${r}_${c}`;
    d.style.background='var(--bg3)';d.style.border='1px solid var(--border)';d.style.borderRadius='4px';
    d.style.width='50px';d.style.height='50px';d.style.fontSize='0.9rem';d.textContent='?';d.style.color='var(--text3)';
    og.appendChild(d);
  }
}
let poolStep=0,poolTimer=null;
function animatePooling(){
  if(poolTimer) clearInterval(poolTimer);poolStep=0;
  initPoolingStep();
  const regions=[[[0,0],[0,1],[1,0],[1,1]],[[0,2],[0,3],[1,2],[1,3]],[[2,0],[2,1],[3,0],[3,1]],[[2,2],[2,3],[3,2],[3,3]]];
  const maxVals=[4,8,3,4];
  poolTimer=setInterval(()=>{
    if(poolStep>=4){clearInterval(poolTimer);return;}
    const reg=regions[poolStep];
    reg.forEach(([r,c])=>{
      const el=document.getElementById(`pi_${r}_${c}`);
      if(el) el.style.background='rgba(255,107,53,0.4)';
    });
    const or=Math.floor(poolStep/2),oc=poolStep%2;
    const op=document.getElementById(`po_${or}_${oc}`);
    if(op){
      op.textContent=maxVals[poolStep];
      op.style.background='rgba(0,255,157,0.2)';op.style.color='var(--green)';op.style.border='1px solid rgba(0,255,157,0.4)';
    }
    poolStep++;
  },600);
}
function resetPoolAnim(){if(poolTimer)clearInterval(poolTimer);poolStep=0;initPoolingStep();}

// ─────────────────────────────────────────
// ReLU CHART
// ─────────────────────────────────────────
function drawReLUChart(){
  const c=document.getElementById('reluCanvas');if(!c)return;
  const ctx=c.getContext('2d');
  ctx.clearRect(0,0,c.width,c.height);
  const W=c.width,H=c.height,pad=30;
  ctx.strokeStyle='rgba(255,255,255,0.1)';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(W/2,pad);ctx.lineTo(W/2,H-pad);ctx.stroke();
  ctx.beginPath();ctx.moveTo(pad,H/2);ctx.lineTo(W-pad,H/2);ctx.stroke();
  ctx.strokeStyle='rgba(168,85,247,0.6)';ctx.lineWidth=2;ctx.setLineDash([5,5]);
  ctx.beginPath();ctx.moveTo(pad,H-pad);ctx.lineTo(W/2,H/2);ctx.lineTo(W-pad,pad);ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle='var(--accent)';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(pad,H/2);ctx.lineTo(W/2,H/2);ctx.lineTo(W-pad,pad);ctx.stroke();
  ctx.fillStyle='var(--accent)';ctx.font='11px Space Mono';
  ctx.fillText('ReLU(x)',W-60,pad+15);
  ctx.fillStyle='rgba(168,85,247,0.8)';ctx.fillText('Linear',pad+5,H-pad-5);
  ctx.fillStyle='rgba(255,255,255,0.4)';ctx.font='10px Space Mono';
  ctx.fillText('x<0: output=0',pad+5,H/2-10);
  ctx.fillText('x>0: output=x',W/2+10,H/2-10);
}

// ─────────────────────────────────────────
// LOSS CHART
// ─────────────────────────────────────────
function drawLossChart(){
  const c=document.getElementById('lossCanvas');if(!c)return;
  const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
  const W=c.width,H=c.height,pad=20;
  const epochs=30;
  const lossData=Array.from({length:epochs},(_, i)=>2.3*Math.exp(-i/8)+0.1+0.05*Math.random());
  const accData=Array.from({length:epochs},(_, i)=>0.1+0.85*(1-Math.exp(-i/6))+0.02*Math.random());
  const maxL=Math.max(...lossData);
  ctx.strokeStyle='rgba(255,255,255,0.05)';ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const y=pad+(H-2*pad)*i/4;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(W-pad,y);ctx.stroke();}
  // loss line
  ctx.strokeStyle='#ff6b35';ctx.lineWidth=2;ctx.beginPath();
  lossData.forEach((v,i)=>{const x=pad+(W-2*pad)*i/(epochs-1),y=pad+(H-2*pad)*(v/maxL);i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});
  ctx.stroke();
  // acc line
  ctx.strokeStyle='var(--green)';ctx.lineWidth=2;ctx.beginPath();
  accData.forEach((v,i)=>{const x=pad+(W-2*pad)*i/(epochs-1),y=H-pad-(H-2*pad)*v;i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);});
  ctx.stroke();
  ctx.fillStyle='#ff6b35';ctx.font='10px Space Mono';ctx.fillText('Loss',W-60,pad+12);
  ctx.fillStyle='var(--green)';ctx.fillText('Accuracy',W-80,pad+26);
}

// ─────────────────────────────────────────
// REAL TENSORFLOW.JS MNIST CNN
// Zero network dependency — generates structured digit training data
// programmatically using canvas rendering, then trains in-browser.
// ─────────────────────────────────────────
let mnistModel = null;
let modelReady = false;

// ── Programmatic digit renderer ──
// Draws each digit 0-9 using canvas text at many sizes, fonts, positions,
// rotations and noise levels to create a diverse training set.
function renderDigitSample(digit, canvasSize) {
  const c = document.createElement('canvas');
  c.width = canvasSize; c.height = canvasSize;
  const ctx = c.getContext('2d');

  // Random augmentation parameters
  const fontSize = 14 + Math.random() * 10;
  const offsetX = (Math.random() - 0.5) * 4;
  const offsetY = (Math.random() - 0.5) * 4;
  const angle   = (Math.random() - 0.5) * 0.4; // radians
  const fonts   = ['Arial', 'Georgia', 'Courier New', 'Verdana', 'Times New Roman'];
  const font    = fonts[Math.floor(Math.random() * fonts.length)];
  const bold    = Math.random() > 0.5 ? 'bold ' : '';

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvasSize, canvasSize);

  ctx.save();
  ctx.translate(canvasSize / 2 + offsetX, canvasSize / 2 + offsetY);
  ctx.rotate(angle);
  ctx.font = `${bold}${fontSize}px ${font}`;
  ctx.fillStyle = `rgb(${200+Math.random()*55|0},${200+Math.random()*55|0},${200+Math.random()*55|0})`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(digit), 0, 0);
  ctx.restore();

  // Add slight noise
  const imgData = ctx.getImageData(0, 0, canvasSize, canvasSize);
  for (let i = 0; i < imgData.data.length; i += 4) {
    const noise = (Math.random() - 0.5) * 30;
    imgData.data[i]   = Math.min(255, Math.max(0, imgData.data[i]   + noise));
    imgData.data[i+1] = Math.min(255, Math.max(0, imgData.data[i+1] + noise));
    imgData.data[i+2] = Math.min(255, Math.max(0, imgData.data[i+2] + noise));
  }
  ctx.putImageData(imgData, 0, 0);

  // Return flat Float32 grayscale [0,1]
  const out = ctx.getImageData(0, 0, canvasSize, canvasSize);
  const arr = new Float32Array(canvasSize * canvasSize);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = (out.data[i*4] + out.data[i*4+1] + out.data[i*4+2]) / (3 * 255);
  }
  return arr;
}

function generateDataset(samplesPerClass, canvasSize) {
  const total = samplesPerClass * 10;
  const images = new Float32Array(total * canvasSize * canvasSize);
  const labels = new Float32Array(total * 10);

  for (let digit = 0; digit < 10; digit++) {
    for (let s = 0; s < samplesPerClass; s++) {
      const idx = digit * samplesPerClass + s;
      const sample = renderDigitSample(digit, canvasSize);
      images.set(sample, idx * canvasSize * canvasSize);
      labels[idx * 10 + digit] = 1; // one-hot
    }
  }
  return { images, labels, total };
}

function buildModel() {
  const model = tf.sequential();
  model.add(tf.layers.conv2d({
    inputShape: [28, 28, 1], kernelSize: 5, filters: 8,
    strides: 1, activation: 'relu', kernelInitializer: 'varianceScaling'
  }));
  model.add(tf.layers.maxPooling2d({ poolSize: [2,2], strides: [2,2] }));
  model.add(tf.layers.conv2d({
    kernelSize: 5, filters: 16, strides: 1,
    activation: 'relu', kernelInitializer: 'varianceScaling'
  }));
  model.add(tf.layers.maxPooling2d({ poolSize: [2,2], strides: [2,2] }));
  model.add(tf.layers.flatten());
  model.add(tf.layers.dense({ units: 128, activation: 'relu' }));
  model.add(tf.layers.dropout({ rate: 0.3 }));
  model.add(tf.layers.dense({
    units: 10, kernelInitializer: 'varianceScaling', activation: 'softmax'
  }));
  model.compile({
    optimizer: tf.train.adam(0.001),
    loss: 'categoricalCrossentropy',
    metrics: ['accuracy']
  });
  return model;
}

async function initRealModel() {
  try {
    const SIZE = 28;
    const SAMPLES_PER_CLASS = 300; // 3000 total samples, 300 per digit
    const EPOCHS = 20;
    const BATCH_SIZE = 64;

    setModelStatus('loading', 'Generating training data...');
    setTrainProgress(2);

    // Yield to browser so UI updates before heavy work
    await new Promise(r => setTimeout(r, 50));

    const { images, labels, total } = generateDataset(SAMPLES_PER_CLASS, SIZE);
    setTrainProgress(10);
    setModelStatus('loading', 'Building CNN...');
    await new Promise(r => setTimeout(r, 30));

    mnistModel = buildModel();

    const xs = tf.tensor4d(images, [total, SIZE, SIZE, 1]);
    const ys = tf.tensor2d(labels, [total, 10]);

    const totalBatches = Math.ceil(total / BATCH_SIZE) * EPOCHS;
    let batchesDone = 0;

    await mnistModel.fit(xs, ys, {
      batchSize: BATCH_SIZE,
      epochs: EPOCHS,
      shuffle: true,
      validationSplit: 0.1,
      callbacks: {
        onEpochEnd: (epoch, logs) => {
          const acc = Math.round((logs.val_acc || logs.val_accuracy || 0) * 100);
          setModelStatus('loading', `Epoch ${epoch+1}/${EPOCHS} — val acc ${acc}%`);
        },
        onBatchEnd: () => {
          batchesDone++;
          const pct = 10 + Math.round((batchesDone / totalBatches) * 88);
          setTrainProgress(pct);
        }
      }
    });

    xs.dispose(); ys.dispose();

    // Warm-up
    const dummy = tf.zeros([1, 28, 28, 1]);
    mnistModel.predict(dummy).dispose();
    dummy.dispose();

    setTrainProgress(100);
    modelReady = true;
    setModelStatus('ready', '✓ CNN trained & ready — draw a digit!');
    setTimeout(() => {
      const wrap = document.getElementById('trainProgressWrap');
      if (wrap) wrap.style.display = 'none';
    }, 1500);

  } catch (err) {
    console.error('Model init error:', err);
    setModelStatus('fallback', '⚠️ Training failed — ' + err.message);
  }
}

function setTrainProgress(pct) {
  const bar = document.getElementById('trainProgressBar');
  if (bar) bar.style.width = pct + '%';
  const label = document.getElementById('trainProgressLabel');
  if (label) label.textContent = pct < 100 ? `Training: ${pct}%` : 'Training complete!';
}

function setModelStatus(state,msg){
  const el=document.getElementById('modelStatus');if(!el)return;
  const styles={
    loading:'background:rgba(234,179,8,0.15);color:#d97706;border:1px solid rgba(234,179,8,0.3);',
    ready:'background:rgba(5,150,105,0.12);color:#059669;border:1px solid rgba(5,150,105,0.3);',
    fallback:'background:rgba(239,68,68,0.1);color:#dc2626;border:1px solid rgba(239,68,68,0.2);',
    predicting:'background:rgba(37,99,235,0.1);color:#2563eb;border:1px solid rgba(37,99,235,0.2);'
  };
  el.style.cssText=`font-size:0.65rem;padding:0.2rem 0.7rem;border-radius:20px;${styles[state]||styles.loading}`;
  el.textContent=msg;
}

// ─────────────────────────────────────────
// DRAW CANVAS
// ─────────────────────────────────────────
let drawing=false;
function initDrawCanvas(){
  const c=document.getElementById('drawCanvas');if(!c)return;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,c.width,c.height);
  c.addEventListener('mousedown',e=>{drawing=true;draw(e);});
  c.addEventListener('mousemove',e=>{if(drawing)draw(e);});
  c.addEventListener('mouseup',()=>{drawing=false;});
  c.addEventListener('mouseleave',()=>{drawing=false;});
  c.addEventListener('touchstart',e=>{drawing=true;draw(e.touches[0]);e.preventDefault();},{passive:false});
  c.addEventListener('touchmove',e=>{if(drawing)draw(e.touches[0]);e.preventDefault();},{passive:false});
  c.addEventListener('touchend',()=>{drawing=false;});
}
function draw(e){
  const c=document.getElementById('drawCanvas');
  const ctx=c.getContext('2d');
  const r=c.getBoundingClientRect();
  const scaleX=c.width/r.width,scaleY=c.height/r.height;
  const x=(e.clientX-r.left)*scaleX,y=(e.clientY-r.top)*scaleY;
  const bs=(parseInt(document.getElementById('brushSize').value)||14)*scaleX;
  ctx.beginPath();ctx.arc(x,y,bs,0,Math.PI*2);
  ctx.fillStyle='white';ctx.fill();
}
function clearCanvas(){
  const c=document.getElementById('drawCanvas');
  const ctx=c.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,c.width,c.height);
  resetPrediction();
}
document.addEventListener('DOMContentLoaded',()=>{initDrawCanvas();initRealModel();});

// ─────────────────────────────────────────
// REAL PREDICTION ENGINE
// ─────────────────────────────────────────
function getCanvasImageTensor(canvas){
  // ── Step 1: read raw pixels from source canvas ──
  const srcCtx = canvas.getContext('2d');
  const srcData = srcCtx.getImageData(0, 0, canvas.width, canvas.height);
  const W = canvas.width, H = canvas.height;

  // ── Step 2: find tight bounding box of the drawn digit ──
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for(let y = 0; y < H; y++){
    for(let x = 0; x < W; x++){
      const i = (y * W + x) * 4;
      const brightness = (srcData.data[i] + srcData.data[i+1] + srcData.data[i+2]) / 3;
      if(brightness > 20){ // threshold — ignore near-black background
        if(x < minX) minX = x; if(x > maxX) maxX = x;
        if(y < minY) minY = y; if(y > maxY) maxY = y;
      }
    }
  }

  // ── Step 3: if canvas is blank, return zeros ──
  if(minX >= maxX || minY >= maxY){
    return tf.zeros([1, 28, 28, 1]);
  }

  // ── Step 4: crop to bounding box, then place centered in a square with padding ──
  // This matches how MNIST digits are formatted (centered, ~20px in a 28px frame)
  const bboxW = maxX - minX + 1;
  const bboxH = maxY - minY + 1;
  const bboxSize = Math.max(bboxW, bboxH);
  const padded = 20; // digit occupies ~20px of the 28px frame (MNIST standard)
  const scale = padded / bboxSize;

  const tmp = document.createElement('canvas');
  tmp.width = 28; tmp.height = 28;
  const ctx = tmp.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 28, 28);

  const destW = bboxW * scale;
  const destH = bboxH * scale;
  const offsetX = (28 - destW) / 2;
  const offsetY = (28 - destH) / 2;

  // Draw cropped+scaled digit centered in 28x28 frame
  ctx.drawImage(canvas, minX, minY, bboxW, bboxH, offsetX, offsetY, destW, destH);

  // ── Step 5: extract pixel values and normalize to [0, 1] ──
  const imgData = ctx.getImageData(0, 0, 28, 28);
  const arr = new Float32Array(28 * 28);
  for(let i = 0; i < arr.length; i++){
    arr[i] = imgData.data[i * 4] / 255; // red channel (white on black = grayscale)
  }
  return tf.tensor4d(arr, [1, 28, 28, 1]);
}

async function runRealPrediction(tensor){
  if(!mnistModel||!modelReady) return null;
  const result=await mnistModel.predict(tensor);
  const probs=await result.data();
  result.dispose();tensor.dispose();
  return Array.from(probs);
}

function logProcessingSteps(cb){
  const log=document.getElementById('processLog');
  const steps=[
    '→ Resizing input to 28×28 pixels...',
    '→ Normalizing pixel values [0,1]...',
    '→ Conv2D Layer 1: 8 filters (5×5), ReLU...',
    '→ MaxPooling2D (2×2, stride 2)...',
    '→ Conv2D Layer 2: 16 filters (5×5), ReLU...',
    '→ MaxPooling2D (2×2, stride 2)...',
    '→ Flatten → 256 features...',
    '→ Dense Layer: 10 neurons (Softmax)...',
    '→ Computing class probabilities...',
    '✓ Real CNN prediction complete!'
  ];
  log.innerHTML='';let i=0;
  const t=setInterval(()=>{
    if(i>=steps.length){clearInterval(t);if(cb)cb();return;}
    const color=steps[i].startsWith('✓')?'var(--green)':'var(--text2)';
    log.innerHTML+=`<div style="animation:stepIn 0.3s ease forwards;opacity:0;color:${color};">${steps[i]}</div>`;
    log.scrollTop=log.scrollHeight;i++;
  },160);
}

async function predictDrawing(){
  if(!modelReady){
    document.getElementById('processLog').innerHTML='<span style="color:var(--yellow);">Model still loading, please wait...</span>';
    return;
  }
  setModelStatus('predicting','🔍 Predicting...');
  const c=document.getElementById('drawCanvas');
  const tensor=getCanvasImageTensor(c);
  logProcessingSteps(async()=>{
    const probs=await runRealPrediction(tensor);
    if(probs){
      const pred=probs.indexOf(Math.max(...probs));
      showPrediction(pred,probs);
      setModelStatus('ready',`✓ Predicted: ${pred} (${Math.round(probs[pred]*100)}% confidence)`);
    }
  });
}

async function predictUploaded(){
  if(!modelReady){
    document.getElementById('processLog').innerHTML='<span style="color:var(--yellow);">Model still loading, please wait...</span>';
    return;
  }
  const img=document.getElementById('uploadedImg');
  if(!img.src||img.src===window.location.href) return;
  setModelStatus('predicting','🔍 Analyzing image...');
  // Draw uploaded image to offscreen canvas
  const tmp=document.createElement('canvas');
  tmp.width=280;tmp.height=280;
  const ctx=tmp.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,280,280);
  // Center-fit the image
  const ratio=Math.min(280/img.naturalWidth,280/img.naturalHeight);
  const nw=img.naturalWidth*ratio,nh=img.naturalHeight*ratio;
  ctx.drawImage(img,(280-nw)/2,(280-nh)/2,nw,nh);
  const tensor=getCanvasImageTensor(tmp);
  logProcessingSteps(async()=>{
    const probs=await runRealPrediction(tensor);
    if(probs){
      const pred=probs.indexOf(Math.max(...probs));
      showPrediction(pred,probs);
      setModelStatus('ready',`✓ Predicted: ${pred} (${Math.round(probs[pred]*100)}% confidence)`);
    }
  });
}

async function predictManual(){
  if(!modelReady){return;}
  // Read 5x5 manual grid, scale up to 28x28
  const inputs=document.querySelectorAll('#manualInputGrid input');
  const vals=Array.from(inputs).map(i=>Math.min(9,Math.max(0,parseFloat(i.value)||0))/9);
  // Create 28x28 from 5x5 by nearest-neighbour
  const tmp=document.createElement('canvas');tmp.width=28;tmp.height=28;
  const ctx=tmp.getContext('2d');
  const imgData=ctx.createImageData(28,28);
  for(let r=0;r<28;r++) for(let c=0;c<28;c++){
    const sr=Math.floor(r*5/28),sc=Math.floor(c*5/28);
    const v=Math.round(vals[sr*5+sc]*255);
    const idx=(r*28+c)*4;
    imgData.data[idx]=v;imgData.data[idx+1]=v;imgData.data[idx+2]=v;imgData.data[idx+3]=255;
  }
  ctx.putImageData(imgData,0,0);
  const tensor=getCanvasImageTensor(tmp);
  logProcessingSteps(async()=>{
    const probs=await runRealPrediction(tensor);
    if(probs){
      const pred=probs.indexOf(Math.max(...probs));
      showPrediction(pred,probs);
      setModelStatus('ready',`✓ Predicted: ${pred} (${Math.round(probs[pred]*100)}% confidence)`);
    }
  });
}

// ─────────────────────────────────────────
// PREDICTION DISPLAY
// ─────────────────────────────────────────
function initConfBars(){
  const div=document.getElementById('confBars');div.innerHTML='';
  ['0','1','2','3','4','5','6','7','8','9'].forEach(l=>{
    const row=document.createElement('div');row.className='conf-bar-row';
    row.innerHTML=`<span class="conf-bar-label">${l}</span><div class="conf-bar-track"><div class="conf-bar-fill" id="cb_${l}" style="width:0%"></div></div><span class="conf-pct" id="cp_${l}">0%</span>`;
    div.appendChild(row);
  });
}

function showPrediction(pred,confs){
  document.getElementById('predLabel').textContent=pred;
  document.getElementById('predConfidence').textContent=`Confidence: ${Math.round(confs[pred]*100)}%`;
  confs.forEach((v,i)=>{
    const pct=Math.round(v*100);
    const bar=document.getElementById(`cb_${i}`);
    const lbl=document.getElementById(`cp_${i}`);
    if(bar){
      bar.style.width=pct+'%';
      bar.style.background=i==pred?'var(--green)':'linear-gradient(90deg,var(--accent),var(--accent3))';
    }
    if(lbl) lbl.textContent=pct+'%';
  });
}

function resetPrediction(){
  document.getElementById('predLabel').textContent='?';
  document.getElementById('predConfidence').textContent='Draw or upload to predict';
  for(let i=0;i<10;i++){
    const b=document.getElementById(`cb_${i}`);const l=document.getElementById(`cp_${i}`);
    if(b)b.style.width='0%';if(l)l.textContent='0%';
  }
}

// ─────────────────────────────────────────
// INPUT MODE SWITCH
// ─────────────────────────────────────────
function switchInputMode(mode){
  document.querySelectorAll('.input-mode-tab').forEach(t=>t.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById('drawMode').style.display='none';
  document.getElementById('uploadMode').style.display='none';
  document.getElementById('manualMode').style.display='none';
  document.getElementById(mode+'Mode').style.display='block';
}

// ─────────────────────────────────────────
// UPLOAD
// ─────────────────────────────────────────
function handleDragOver(e){e.preventDefault();document.getElementById('uploadZone').classList.add('dragover');}
function handleDrop(e){e.preventDefault();document.getElementById('uploadZone').classList.remove('dragover');const f=e.dataTransfer.files[0];if(f)processFile(f);}
function handleUpload(e){const f=e.target.files[0];if(f)processFile(f);}
function processFile(f){
  const r=new FileReader();
  r.onload=e=>{
    document.getElementById('uploadedImg').src=e.target.result;
    document.getElementById('uploadPreview').style.display='block';
  };r.readAsDataURL(f);
}

// ─────────────────────────────────────────
// MANUAL GRID
// ─────────────────────────────────────────
function initManualGrid(){
  const g=document.getElementById('manualInputGrid');if(!g)return;g.innerHTML='';
  const sample=[[0,0,1,1,0],[0,1,1,0,0],[0,1,1,0,0],[0,1,1,0,0],[0,0,1,1,0]];
  for(let r=0;r<5;r++){
    const row=document.createElement('div');row.className='manual-row';
    for(let c=0;c<5;c++){
      const inp=document.createElement('input');inp.type='number';inp.className='manual-cell';
      inp.min=0;inp.max=9;inp.value=sample[r][c];row.appendChild(inp);
    }
    g.appendChild(row);
  }
}

// ─────────────────────────────────────────
// VIDEO
// ─────────────────────────────────────────
function loadVideo(id,card){
  document.getElementById('mainVideoFrame').src=`https://www.youtube.com/embed/${id}`;
  document.querySelectorAll('.video-card').forEach(c=>c.classList.remove('active-vid'));
  card.classList.add('active-vid');
}

// ─────────────────────────────────────────
// FC NETWORK VIZ
// ─────────────────────────────────────────
function initFCNetwork(){
  drawFCConnections('fcSvg1','fc-layer-0','fc-layer-1',5,4);
  drawFCConnections('fcSvg2','fc-layer-1','fc-layer-2',4,3);
  drawFCConnections('fcSvg3','fc-layer-2','fc-layer-3',3,2);
}
function drawFCConnections(svgId,fromId,toId,fn,tn){}
function lightFC(n){
  ['fn5','fn6','fn7','fn8'].forEach((id,i)=>{
    setTimeout(()=>{
      const el=document.getElementById(id);
      if(el){el.classList.add('lit');setTimeout(()=>{el.classList.remove('lit');},400);}
    },i*80);
  });
  setTimeout(()=>{
    ['fn9','fn10','fn11'].forEach((id,i)=>{
      setTimeout(()=>{
        const el=document.getElementById(id);
        if(el){el.classList.add('lit');setTimeout(()=>{el.classList.remove('lit');},400);}
      },i*80);
    });
  },350);
  setTimeout(()=>{
    ['fn12','fn13'].forEach((id,i)=>{
      setTimeout(()=>{
        const el=document.getElementById(id);
        if(el){el.classList.add('lit');setTimeout(()=>{el.classList.remove('lit');},600);}
      },i*80);
    });
  },700);
}

// ─────────────────────────────────────────
// CANVAS PIXEL VIZ
// ─────────────────────────────────────────
function drawInputVizCanvas(){
  const c=document.getElementById('inputVizCanvas');if(!c)return;
  const ctx=c.getContext('2d');
  const data=[[1,1,1,0,0,0],[0,1,1,1,0,0],[0,0,1,1,1,0],[0,0,0,1,1,1],[0,0,0,1,1,0],[0,0,1,1,0,0]];
  const size=20;
  data.forEach((row,r)=>row.forEach((v,c2)=>{
    ctx.fillStyle=v?`rgba(0,229,255,${0.3+v*0.5})`:`rgba(4,8,15,0.8)`;
    ctx.fillRect(c2*size,r*size,size,size);
    ctx.strokeStyle='rgba(0,229,255,0.1)';ctx.strokeRect(c2*size,r*size,size,size);
  }));
}

// ─────────────────────────────────────────
// QUIZ
// ─────────────────────────────────────────
const quizData=[
  {q:'What does CNN stand for in deep learning?',opts:['Cascaded Neural Network','Convolutional Neural Network','Centered Normalization Network','Computational Node Network'],ans:1,exp:'CNN = Convolutional Neural Network. It uses convolution operations to extract spatial features from grid-like data such as images.'},
  {q:'What is the purpose of a Pooling Layer in a CNN?',opts:['Increase spatial dimensions','Add more filters','Reduce spatial dimensions and computation','Apply non-linearity'],ans:2,exp:'Pooling (Max/Avg) reduces the spatial size of feature maps, decreasing computation and providing translation invariance.'},
  {q:'ReLU activation function outputs:',opts:['max(0, x)','min(0, x)','x²','1/(1+e⁻ˣ)'],ans:0,exp:'ReLU(x) = max(0, x). All negative values become 0; positive values pass through unchanged.'},
  {q:'If input is 32×32, kernel is 5×5, stride=1, padding=0 — what is the output size?',opts:['32×32','28×28','30×30','27×27'],ans:1,exp:'Output = ⌊(32 - 5 + 0) / 1⌋ + 1 = 28. So the output feature map is 28×28.'},
  {q:'Which layer converts the 3D feature map to a 1D vector before FC layers?',opts:['Pooling Layer','ReLU Layer','Flatten Layer','Softmax Layer'],ans:2,exp:'The Flatten layer reshapes the 3D tensor (e.g., 4×4×64) into a 1D vector (1024 values) to feed into Dense layers.'}
];
let qIdx=0,score=0,answered=false;
function loadQuiz(){renderQuestion();}
function renderQuestion(){
  answered=false;
  const q=quizData[qIdx];
  document.getElementById('quizQ').textContent=q.q;
  document.getElementById('qNum').textContent=qIdx+1;
  document.getElementById('qScore').textContent=score;
  document.getElementById('qResult').textContent='';
  document.getElementById('quizFeedback').style.display='none';
  document.getElementById('nextQBtn').style.display='none';
  const opts=document.getElementById('quizOptions');opts.innerHTML='';
  q.opts.forEach((o,i)=>{
    const btn=document.createElement('button');btn.className='quiz-opt';btn.textContent=o;
    btn.onclick=()=>answerQuiz(i,btn);opts.appendChild(btn);
  });
}
function answerQuiz(i,btn){
  if(answered)return;answered=true;
  const q=quizData[qIdx];
  const fb=document.getElementById('quizFeedback');
  if(i===q.ans){
    btn.classList.add('correct');score++;
    fb.style.display='block';fb.style.background='rgba(0,255,157,0.1)';fb.style.border='1px solid rgba(0,255,157,0.3)';fb.style.color='var(--green)';
    fb.textContent='Correct! '+q.exp;
  } else {
    btn.classList.add('wrong');
    document.querySelectorAll('.quiz-opt')[q.ans].classList.add('correct');
    fb.style.display='block';fb.style.background='rgba(255,68,68,0.1)';fb.style.border='1px solid rgba(255,68,68,0.3)';fb.style.color='#ff6b6b';
    fb.textContent='Incorrect. '+q.exp;
  }
  document.getElementById('qScore').textContent=score;
  document.getElementById('nextQBtn').style.display='block';
  if(qIdx===quizData.length-1) document.getElementById('nextQBtn').textContent=`Finish (${score}/5)`;
}
function nextQuestion(){
  qIdx++;
  if(qIdx>=quizData.length){
    document.getElementById('quizQ').textContent=`Quiz Complete! You scored ${score}/5 ${score>=4?'🎉 Excellent!':score>=2?'Good effort!':'Keep studying!'}`;
    document.getElementById('quizOptions').innerHTML='';
    document.getElementById('quizFeedback').style.display='none';
    document.getElementById('nextQBtn').style.display='none';
    document.getElementById('qResult').textContent=`Final Score: ${score}/5`;
    document.getElementById('resetQuizBtn').style.display = 'inline-block';
    return;
  }
  renderQuestion();
}
function resetQuiz(){
  qIdx = 0;
  score = 0;

  document.getElementById('qScore').textContent = '0';
  document.getElementById('resetQuizBtn').style.display = 'none';

  renderQuestion();
}

// ─── NETWORK DEVICE DETECTOR ───
const NET_CLASSES = [
  { id:'router',   name:'Router',         icon:'📡', color:'#2563eb',
    info:'A router directs data packets between computer networks. It connects your LAN to the internet, assigns IP addresses via DHCP, and provides NAT. Used in homes, offices and data centres.' },
  { id:'switch',   name:'Network Switch',  icon:'🔀', color:'#0891b2',
    info:'A switch connects devices within the same LAN and forwards frames based on MAC addresses. Operates at Layer 2 (Data Link). Managed switches support VLANs and QoS.' },
  { id:'hub',      name:'Hub',             icon:'🔌', color:'#7c3aed',
    info:'A hub broadcasts all incoming data to every connected port. It operates at Layer 1 (Physical) and cannot filter traffic, making it obsolete in modern networks.' },
  { id:'modem',    name:'Modem',           icon:'📶', color:'#059669',
    info:'A modem modulates/demodulates signals to transmit data over telephone or cable lines. It converts digital data to analog signals and back, connecting your network to the ISP.' },
  { id:'server',   name:'Server',          icon:'🖥️', color:'#d97706',
    info:'A server is a high-performance computer that provides services (web, file, email, DNS) to clients over a network. Runs 24/7, has redundant power supplies and RAID storage.' },
  { id:'cable',    name:'Ethernet Cable',  icon:'🔗', color:'#dc2626',
    info:'Ethernet cables (Cat5e, Cat6, Cat6a) carry data signals between network devices. Twisted pairs reduce electromagnetic interference. Supports speeds from 100Mbps to 10Gbps.' },
];

let ndMobileNet = null;
let ndClassData = {}; // { classId: { embeddings: [], count: 0 } }
let ndClassifier = null;
let ndModelTrained = false;
let ndActiveClass = null;

function initNdClassData(){
  NET_CLASSES.forEach(c => { ndClassData[c.id] = { embeddings: [], count: 0, thumbs: [] }; });
}

function renderDeviceClasses(){
  const g = document.getElementById('deviceClasses');
  g.innerHTML = '';
  NET_CLASSES.forEach(c => {
    const count = ndClassData[c.id] ? ndClassData[c.id].count : 0;
    const hasImages = count >= 3;
    const card = document.createElement('div');
    card.className = 'device-class-card' + (hasImages ? ' has-images' : '');
    card.id = 'dcc_' + c.id;
    card.innerHTML = `
      <span class="dc-icon">${c.icon}</span>
      <div class="dc-info">
        <div class="dc-name">${c.name}</div>
        <div class="dc-count">${count} image${count !== 1 ? 's' : ''}</div>
      </div>
      <button class="dc-add" onclick="selectNdClass('${c.id}')">+ Add</button>
    `;
    g.appendChild(card);
  });
}

function selectNdClass(classId){
  ndActiveClass = classId;
  document.getElementById('ndFileInput').click();
}

async function handleNdUpload(e){
  const files = Array.from(e.target.files);
  if(!files.length || !ndActiveClass) return;
  e.target.value = '';

  if(!ndMobileNet){
    ndSetStatus('Loading MobileNet (first time only)...');
    showNdProgress(true);
    setNdProgress(5, 'Loading MobileNet feature extractor...');
    try {
      ndMobileNet = await mobilenet.load({ version: 2, alpha: 1.0 });
      setNdProgress(30, 'MobileNet loaded ✓');
      ndSetStatus('✓ MobileNet loaded! Now extracting features from your images...');
    } catch(err){
      ndSetStatus('❌ Failed to load MobileNet: ' + err.message);
      showNdProgress(false);
      return;
    }
  }

  ndSetStatus(`📸 Processing ${files.length} image(s) for class: <strong>${NET_CLASSES.find(c=>c.id===ndActiveClass).name}</strong>...`);

  let processed = 0;
  for(const file of files){
    const img = await loadImageFromFile(file);
    const embedding = tf.tidy(() => {
      const imgTensor = tf.browser.fromPixels(img).toFloat();
      const resized = tf.image.resizeBilinear(imgTensor, [224, 224]);
      const normalized = resized.div(127.5).sub(1);
      const batched = normalized.expandDims(0);
      return ndMobileNet.infer(batched, true);
    });

    ndClassData[ndActiveClass].embeddings.push(embedding);
    ndClassData[ndActiveClass].count++;
    ndClassData[ndActiveClass].thumbs.push(img.src);

    processed++;
    const pct = 30 + Math.round((processed / files.length) * 60);
    setNdProgress(pct, `Processed ${processed}/${files.length} images...`);
  }

  setNdProgress(100, `✓ ${processed} images added to ${NET_CLASSES.find(c=>c.id===ndActiveClass).name}`);
  setTimeout(() => showNdProgress(false), 1500);

  renderDeviceClasses();
  updateNdPreviews();
  ndSetStatus(`✓ Added ${processed} image(s) to <strong>${NET_CLASSES.find(c=>c.id===ndActiveClass).name}</strong>. Total: ${ndClassData[ndActiveClass].count} images. Add more classes or click Train Model.`);
}

function loadImageFromFile(file){
  return new Promise(res => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => res(img);
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function updateNdPreviews(){
  const section = document.getElementById('ndPreviewsSection');
  const grid = document.getElementById('ndPreviewsGrid');
  const allThumbs = Object.values(ndClassData).flatMap(d => d.thumbs);
  if(allThumbs.length === 0){ section.style.display = 'none'; return; }
  section.style.display = 'block';
  grid.innerHTML = allThumbs.slice(-20).map(src =>
    `<img src="${src}" class="preview-thumb" title="Training image">`
  ).join('');
}

async function trainNetworkModel(){
  const trainableClasses = NET_CLASSES.filter(c => ndClassData[c.id].count >= 3);
  if(trainableClasses.length < 2){
    ndSetStatus('Please add at least 3 images each to 2 or more device classes before training.');
    return;
  }
  if(!ndMobileNet){
    ndSetStatus('Loading MobileNet first...');
    showNdProgress(true);
    setNdProgress(5, 'Loading MobileNet...');
    ndMobileNet = await mobilenet.load({ version: 2, alpha: 1.0 });
    setNdProgress(20, 'MobileNet loaded ✓');
  }

  ndSetStatus('Building classifier head and training...');
  showNdProgress(true);
  setNdProgress(10, 'Preparing training data...');
  await new Promise(r => setTimeout(r, 30));

  const allEmbeddings = [];
  const allLabels = [];
  const classCount = trainableClasses.length;

  trainableClasses.forEach((cls, labelIdx) => {
    ndClassData[cls.id].embeddings.forEach(emb => {
      allEmbeddings.push(emb);
      const oneHot = new Array(classCount).fill(0);
      oneHot[labelIdx] = 1;
      allLabels.push(oneHot);
    });
  });

  const embDim = allEmbeddings[0].shape[1];
  const xsTrain = tf.concat(allEmbeddings, 0);
  const ysTrain = tf.tensor2d(allLabels);

  ndClassifier = tf.sequential();
  ndClassifier.add(tf.layers.dense({
    inputShape: [embDim],
    units: 128,
    activation: 'relu',
    kernelInitializer: 'varianceScaling'
  }));
  ndClassifier.add(tf.layers.dropout({ rate: 0.3 }));
  ndClassifier.add(tf.layers.dense({
    units: classCount,
    activation: 'softmax',
    kernelInitializer: 'varianceScaling'
  }));
  ndClassifier.compile({
    optimizer: tf.train.adam(0.0005),
    loss: 'categoricalCrossentropy',
    metrics: ['accuracy']
  });

  setNdProgress(20, 'Training classifier...');
  const EPOCHS = 40;
  let batchesDone = 0;

  await ndClassifier.fit(xsTrain, ysTrain, {
    batchSize: 16,
    epochs: EPOCHS,
    shuffle: true,
    validationSplit: 0.1,
    callbacks: {
      onEpochEnd: (epoch, logs) => {
        const acc = Math.round((logs.val_acc || logs.val_accuracy || logs.acc || 0) * 100);
        const pct = 20 + Math.round((epoch / EPOCHS) * 75);
        setNdProgress(pct, `Epoch ${epoch+1}/${EPOCHS} — accuracy: ${acc}%`);
      },
      onBatchEnd: () => { batchesDone++; }
    }
  });

  xsTrain.dispose(); ysTrain.dispose();

  setNdProgress(100, '✓ Training complete!');
  ndModelTrained = true;

  const badge = document.getElementById('ndModelBadge');
  badge.style.cssText = 'font-size:0.65rem;padding:0.2rem 0.7rem;border-radius:20px;margin-left:0.5rem;background:rgba(5,150,105,0.12);color:#059669;border:1px solid rgba(5,150,105,0.3);';
  badge.textContent = `✓ Trained on ${trainableClasses.length} classes`;

  ndSetStatus(`✓ Model trained on ${trainableClasses.length} device classes: ${trainableClasses.map(c=>c.name).join(', ')}. Now upload a test image!`);

  buildNdConfBars(trainableClasses);
  document.getElementById('ndResultPanel').style.display = 'block';
  document.getElementById('ndNotTrainedMsg').style.display = 'none';

  setTimeout(() => showNdProgress(false), 2000);
}

function buildNdConfBars(classes){
  const div = document.getElementById('ndConfBars');
  div.innerHTML = classes.map(c => `
    <div class="nd-bar-row">
      <span class="nd-bar-icon">${c.icon}</span>
      <span class="nd-bar-label">${c.name}</span>
      <div class="nd-bar-track"><div class="nd-bar-fill" id="ndb_${c.id}" style="width:0%;background:${c.color};"></div></div>
      <span class="nd-bar-pct" id="ndp_${c.id}">0%</span>
    </div>
  `).join('');
}

async function handleNdTest(e){
  const file = e.target.files[0];
  if(!file) return;
  e.target.value = '';

  if(!ndModelTrained){
    ndSetStatus('⚠️ Please train the model first using Step 1.');
    return;
  }

  const img = await loadImageFromFile(file);
  const preview = document.getElementById('ndTestPreview');
  preview.src = img.src;
  preview.style.display = 'block';

  ndSetStatus('🔍 Running CNN prediction...');

  const embedding = tf.tidy(() => {
    const imgTensor = tf.browser.fromPixels(img).toFloat();
    const resized = tf.image.resizeBilinear(imgTensor, [224, 224]);
    const normalized = resized.div(127.5).sub(1);
    const batched = normalized.expandDims(0);
    return ndMobileNet.infer(batched, true);
  });

  const predTensor = ndClassifier.predict(embedding);
  const probs = await predTensor.data();
  predTensor.dispose(); embedding.dispose();

  const trainableClasses = NET_CLASSES.filter(c => ndClassData[c.id].count >= 3);
  const probArr = Array.from(probs);
  const maxIdx = probArr.indexOf(Math.max(...probArr));
  const predClass = trainableClasses[maxIdx];
  const confidence = Math.round(probArr[maxIdx] * 100);

  document.getElementById('ndPredIcon').textContent = predClass.icon;
  document.getElementById('ndPredName').textContent = predClass.name;
  document.getElementById('ndPredConf').textContent = `Confidence: ${confidence}%`;
  document.getElementById('ndDeviceInfoTitle').textContent = predClass.name + ' — What is it?';
  document.getElementById('ndDeviceInfoText').textContent = predClass.info;

  trainableClasses.forEach((cls, i) => {
    const pct = Math.round(probArr[i] * 100);
    const bar = document.getElementById('ndb_' + cls.id);
    const lbl = document.getElementById('ndp_' + cls.id);
    if(bar){ bar.style.width = pct + '%'; }
    if(lbl){ lbl.textContent = pct + '%'; }
  });

  ndSetStatus(`✓ Predicted: <strong>${predClass.name}</strong> with <strong>${confidence}%</strong> confidence.`);
}

function ndSetStatus(html){
  const el = document.getElementById('ndStatusBar');
  if(el){ el.innerHTML = `<div style="animation:stepIn 0.3s ease forwards;">${html}</div>`; }
}
function showNdProgress(show){
  const el = document.getElementById('ndProgressWrap');
  if(el) el.style.display = show ? 'block' : 'none';
}
function setNdProgress(pct, label){
  const bar = document.getElementById('ndProgressFill');
  const lbl = document.getElementById('ndProgressLabel');
  if(bar) bar.style.width = pct + '%';
  if(lbl) lbl.textContent = label;
}
function resetNetDetector(){
  Object.values(ndClassData).forEach(d => d.embeddings.forEach(e => e.dispose()));
  initNdClassData();
  if(ndClassifier){ ndClassifier.dispose(); ndClassifier = null; }
  ndModelTrained = false;
  renderDeviceClasses();
  updateNdPreviews();
  ndSetStatus('💡 Reset complete. Add images to device classes and train again.');
  document.getElementById('ndResultPanel').style.display = 'none';
  document.getElementById('ndNotTrainedMsg').style.display = 'block';
  document.getElementById('ndTestPreview').style.display = 'none';
  const badge = document.getElementById('ndModelBadge');
  badge.style.cssText = 'font-size:0.65rem;padding:0.2rem 0.7rem;border-radius:20px;margin-left:0.5rem;background:rgba(234,179,8,0.15);color:#d97706;border:1px solid rgba(234,179,8,0.3);';
  badge.textContent = 'Not trained yet';
}

document.addEventListener('DOMContentLoaded', () => {
  initNdClassData();
  renderDeviceClasses();
});


function downloadQuizResult() {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', { year:'numeric', month:'long', day:'numeric' });
  const timeStr = now.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' });
  const pct = Math.round((score / 5) * 100);
  const grade = score >= 5 ? 'A+' : score === 4 ? 'A' : score === 3 ? 'B' : score === 2 ? 'C' : 'D';
  const remark = score >= 4 ? 'Excellent! Strong CNN knowledge.' : score >= 2 ? 'Good effort! Review the concepts and try again.' : 'Keep studying! Revisit the Learn section.';
  const stars = '★'.repeat(score) + '☆'.repeat(5 - score);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>CNN Quiz Result</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700;800&family=Space+Mono:wght@400;700&display=swap');
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background: #0a0a0f; color: #e8e6f0; font-family: 'Sora', sans-serif; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:2rem; }
  .card { background: linear-gradient(135deg, #12121f 0%, #1a1a2e 100%); border: 1px solid rgba(99,102,241,0.3); border-radius: 20px; padding: 3rem 2.5rem; max-width: 560px; width:100%; box-shadow: 0 0 60px rgba(99,102,241,0.15), 0 0 0 1px rgba(99,102,241,0.1); text-align:center; }
  .badge { display:inline-block; background: rgba(99,102,241,0.15); border: 1px solid rgba(99,102,241,0.4); color: #818cf8; font-family:'Space Mono',monospace; font-size:0.7rem; letter-spacing:0.15em; padding:0.35rem 1rem; border-radius:20px; margin-bottom:1.5rem; text-transform:uppercase; }
  .logo { font-family:'Space Mono',monospace; font-size:1.1rem; color:#818cf8; letter-spacing:0.1em; margin-bottom:0.5rem; }
  h1 { font-size:1.8rem; font-weight:800; color:#fff; margin-bottom:0.4rem; }
  h1 span { background: linear-gradient(90deg,#818cf8,#00c6ff); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }
  .subtitle { color:#9ca3af; font-size:0.9rem; margin-bottom:2rem; }
  .score-ring { width:130px; height:130px; border-radius:50%; background: conic-gradient(#6366f1 ${pct * 3.6}deg, #1e1e35 0deg); display:flex; align-items:center; justify-content:center; margin:0 auto 1.5rem; position:relative; }
  .score-inner { width:100px; height:100px; border-radius:50%; background:#12121f; display:flex; flex-direction:column; align-items:center; justify-content:center; }
  .score-num { font-size:2rem; font-weight:800; color:#fff; font-family:'Space Mono',monospace; line-height:1; }
  .score-denom { font-size:0.75rem; color:#6b7280; font-family:'Space Mono',monospace; }
  .grade { font-size:2.5rem; font-weight:800; color:#818cf8; margin-bottom:0.25rem; }
  .stars { font-size:1.4rem; color:#f59e0b; letter-spacing:0.1em; margin-bottom:0.5rem; }
  .pct { font-family:'Space Mono',monospace; font-size:1rem; color:#00c6ff; margin-bottom:0.5rem; }
  .remark { background:rgba(99,102,241,0.08); border:1px solid rgba(99,102,241,0.2); border-radius:10px; padding:0.8rem 1.2rem; color:#c4b5fd; font-size:0.88rem; margin:1rem 0 1.5rem; }
  .meta { font-size:0.75rem; color:#6b7280; font-family:'Space Mono',monospace; line-height:1.8; }
  .divider { border:none; border-top:1px solid rgba(99,102,241,0.15); margin:1.5rem 0; }
  .footer { font-size:0.7rem; color:#4b5563; margin-top:1.5rem; font-family:'Space Mono',monospace; }
  @media print { body { background:#fff; } .card { box-shadow:none; border-color:#ddd; background:#fff; color:#111; } h1 span { color:#6366f1; -webkit-text-fill-color:#6366f1; } .badge,.remark { border-color:#ddd; color:#6366f1; } .meta,.subtitle { color:#555; } }
</style>
</head>
<body>
<div class="card">
  <div class="badge">CNN — Arctic Depth</div>
  <div class="logo">CNN VISUALIZATION</div>
  <h1>Quiz <span>Result</span></h1>
  <p class="subtitle">Interactive CNN Learning Platform</p>
  <div class="score-ring">
    <div class="score-inner">
      <span class="score-num">${score}</span>
      <span class="score-denom">/ 5</span>
    </div>
  </div>
  <div class="grade">Grade: ${grade}</div>
  <div class="stars">${stars}</div>
  <div class="pct">${pct}% Correct</div>
  <div class="remark">${remark}</div>
  <hr class="divider">
  <div class="meta">
    Date: ${dateStr}<br>
    Time: ${timeStr}<br>
    Questions: 5 &nbsp;|&nbsp; Correct: ${score} &nbsp;|&nbsp; Wrong: ${5 - score}
  </div>
  <div class="footer">Developed By — Alvin Binoy (24BYB1163) &amp; Alvin Ashish (24BYB1165)</div>
</div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `CNN_Quiz_Result_${score}of5.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function downloadCheatSheet() {
  var b64 = "JVBERi0xLjQKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSIC9GMiAzIDAgUiAvRjMgNCAwIFIgL0Y0IDUgMCBSCj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMSAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL0Jhc2VGb250IC9IZWx2ZXRpY2EtQm9sZCAvRW5jb2RpbmcgL1dpbkFuc2lFbmNvZGluZyAvTmFtZSAvRjIgL1N1YnR5cGUgL1R5cGUxIC9UeXBlIC9Gb250Cj4+CmVuZG9iago0IDAgb2JqCjw8Ci9CYXNlRm9udCAvQ291cmllci1Cb2xkIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMyAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjUgMCBvYmoKPDwKL0Jhc2VGb250IC9TeW1ib2wgL05hbWUgL0Y0IC9TdWJ0eXBlIC9UeXBlMSAvVHlwZSAvRm9udAo+PgplbmRvYmoKNiAwIG9iago8PAovQ29udGVudHMgMTEgMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUuMjc1NiA4NDEuODg5OCBdIC9QYXJlbnQgMTAgMCBSIC9SZXNvdXJjZXMgPDwKL0ZvbnQgMSAwIFIgL1Byb2NTZXQgWyAvUERGIC9UZXh0IC9JbWFnZUIgL0ltYWdlQyAvSW1hZ2VJIF0KPj4gL1JvdGF0ZSAwIC9UcmFucyA8PAoKPj4gCiAgL1R5cGUgL1BhZ2UKPj4KZW5kb2JqCjcgMCBvYmoKPDwKL0NvbnRlbnRzIDEyIDAgUiAvTWVkaWFCb3ggWyAwIDAgNTk1LjI3NTYgODQxLjg4OTggXSAvUGFyZW50IDEwIDAgUiAvUmVzb3VyY2VzIDw8Ci9Gb250IDEgMCBSIC9Qcm9jU2V0IFsgL1BERiAvVGV4dCAvSW1hZ2VCIC9JbWFnZUMgL0ltYWdlSSBdCj4+IC9Sb3RhdGUgMCAvVHJhbnMgPDwKCj4+IAogIC9UeXBlIC9QYWdlCj4+CmVuZG9iago4IDAgb2JqCjw8Ci9QYWdlTW9kZSAvVXNlTm9uZSAvUGFnZXMgMTAgMCBSIC9UeXBlIC9DYXRhbG9nCj4+CmVuZG9iago5IDAgb2JqCjw8Ci9BdXRob3IgKFwoYW5vbnltb3VzXCkpIC9DcmVhdGlvbkRhdGUgKEQ6MjAyNjA0MTMxODQ4NDMrMDAnMDAnKSAvQ3JlYXRvciAoXCh1bnNwZWNpZmllZFwpKSAvS2V5d29yZHMgKCkgL01vZERhdGUgKEQ6MjAyNjA0MTMxODQ4NDMrMDAnMDAnKSAvUHJvZHVjZXIgKFJlcG9ydExhYiBQREYgTGlicmFyeSAtIFwob3BlbnNvdXJjZVwpKSAKICAvU3ViamVjdCAoXCh1bnNwZWNpZmllZFwpKSAvVGl0bGUgKFwoYW5vbnltb3VzXCkpIC9UcmFwcGVkIC9GYWxzZQo+PgplbmRvYmoKMTAgMCBvYmoKPDwKL0NvdW50IDIgL0tpZHMgWyA2IDAgUiA3IDAgUiBdIC9UeXBlIC9QYWdlcwo+PgplbmRvYmoKMTEgMCBvYmoKPDwKL0ZpbHRlciBbIC9BU0NJSTg1RGVjb2RlIC9GbGF0ZURlY29kZSBdIC9MZW5ndGggMzQ1Ngo+PgpzdHJlYW0KR2IhI14+P2ZpUSZxL3FFZUMwR0EhP25qJ1E9ZVxZJCVYQFMhPSheKEIlT1pkMi0vSElraS5rPE46WDlnSUItUlJLLWFbcm9GTTs1PkNBXzk/JDMvTiRIVyJDTSNWKi9fIyJHLj83O0hYUio3a0QsUmwoZjMxaDJocElJa1tsP3U1TldeMzpyQlRmT2ApWVYnYDhOLSg5JWtnL2JgPVwtMGpPPCU7Kl9vIk9MYWUuci1nNyssP2MrSWJaXU91PSMzLiI+bkpkaVhedVIpPnIhV01sPkNdSUAkZVVrOWpnLT9CKy5JMmhqQVNYTXBqKU5NL29eZypJZ1h0UmxpXUxwaUw2bDluSV1ca24xZk1EK2FxLVExVWAxOUElMmUyRHNic1lyV1hKIytHc2pCNF5iT2AuYHFLcSdoTy9pMllzMF1cKGNzNl4pNGBpYnU+clQ5R0lwZk4lNjhAQnV1LWRLK0NWPkBhbCZCS0ZJIV1PKDl0Vyt1LGJwWkhyW0Q4ZD5kR3AmWSojO1Q+JGRZNmtrOzUrTWNsb0I+ZjBJLypPNnIiV2FMV2NvZlE0NTRJVzg7OVBhaFFnTUZcdHBAQ0piIjZaUjtROnJPXiMtQFFWR0FKJzQrOWhUNVZcJVdkMV5dLj9cLzcwKCFTSCUqNjdBOiE6SUU8bmFFYikyYmwrZj9WSSdyVzw4c05RLHUyclhYc2dSWjZAZWRsZ0Q4ZWdfXCsxJUFZWVo2c0NdQ0ZcdHFXM1hjLT1iNG9OVVRdbShAcWsxcUtHQ2lUSSgyRXJVQjVsQ0ZlNSVpaEMiXGpCSTwvMU8jKVRbKnNKPkBJbzpMOCw0TnVuOnRMUGslPDJDSlApaHApW29AMyZecDpPO0sjJCdhb3EqcGNwWy5tZSklT2pUI2BWSW1xVE9aN0Zfb2lcbkFJWTRyNyppb2knUyduLkxiXDovLWBBUGRnUFAzazorZjxbLUhiXzBQPDRLVUxKTGotLERVNC9SZShXMGIvLS5SKkIqMWJAZSZSMGc+MG9uMjk8Rm41W2tTJURPZUdDV1tZQGxkPW0wJihUaWdxP0gudWpaOT47YltoamVqLSdyO1FOWz4hQERGYVwvU09LNTElXFN0W15jVj0tYSlKYylFUkRzJU43XyEicltxPzJgR0Y4NTtvOUgtbG8hS3B1cyQtRUk5ayM1WU43MyNYZil1XWNbSVNbJFxSaWkiTDVGJ281W1oqLUNlN286Nm5zWFs4I2NWbUYwKzIuXnEqQlZaU3BGTFcxJVJuViwyUys0bHM4LDAjKWFzU1VTRCtANzE4clNyKCFNOGNkRU1OMWpGUjRdSF9nZDhiMmpiYHJVOnVWQmJgPFVORk5fUCIlTy5XaiItRVUjQjhRIW8yaE9OSk5eM0ZOIjFYZzVVXTFiO19FRj4qMWdhSEw6WzlfKDNAKTxtMWwpdSE9I2BDXjk4OTsrMydqS0RMVXQ9IiYqJy47YWpuIlEqMiNWPUpdJUtZaDE9JClkbGprPmdYdG1aaVpvRWM2aCFGUiFCNCs/JCcrM1ttY2hGRjNqSFJIJCMkaixCNkpnT1JJLzNYLylRLUQrOEdTTCxhamJsNmNQKURhc0xiJj85cSYqT10xRy08MF80JlBaOGlHLlRLaypYJEY2cVdrX001SlghKjRKWWZGTFxQSUtvOTJzQ3BJOWNedGtFPXF1PU5uZExiOCdUbkElQypuZTc/bGpQb08hZXFZTjlyaEVXbEdsTDxnKHIjOG5yZ2c1Q0xeM2FdSFdqZHRyXVJKVjhcXEVdWTJHaFhSMCJaNC0tX09VVyMocG8nQCI4XUU/OltsZCZULTRWZjs7dGU5NVlgWjpPWlxWZ2pJU1xsSj1aXStnSDZURDhIVWVWOXBOVWQzSDN0OGRvUGM1NipZLihgPEM2T1okMEI+bmp1SmFibkpwJCUpKDtbISlhJkUvRUctTjAqYihfQUwkO1EqW05bL2gpKz0iLUJlNWIxdCYqbSMiXS5JM1YlbiZoQ0kyI2w5UyJiKVZoL0UmaS86JCwuTlhVVlI5ZFZXMD1pWlNoRXFLLicyJTslNCt1cDArYmo5KENEL24zUm4ta00lTUZxNlwyQXBBZGZScXVCOzoiX2cocSg4TzgyLkQ7WF5Sbz1eLWtUbGNLPTNtZnRWWDNTLSRsT0tLZWQiQiFsPjduMyEtSigtS0trcVA2XnBAIklpcURUIVFXJSlccnNsWDctYHFbSCpKNnA7Wl4nVjRMMGZdTzw0YCEoYm9dWV4kVWMqQDM4M2pOZHM4PUlGNmM8RVdaI1RMcyNJT1kwYkhzQGctQidsZ2lGIUxgaVFhJEA5bSM6VU43aUsuJmNAcFohcjBELi82U0FxQD1bSSc1ZWkuI1NgXiJrYGVoTE1JKjQzQE5BNXArT15WOy0mSEM3UTdyQmJTP2xiYGZhMlVXPDNNcU40JiVxLW1URidhMl1pVVRocnFWOD5UOjFXNiIjJUFtKUwzRWolI15QUiVuWCtMKWYrOiRyQVxdPjk0Xk1ePyxxR1lbKDgnIjh0I3JTWlArRmJZXW9qYDloLicmYCl1VkQzXjtEdUIsbU5VI1dIQkNrVCZYY1xoJVJNPWlKImxlPixHOzMlYmo5LkZzRV5NcW5wQC1TR0NESSQ6YlJgYTgiKW8rZVxVSiRSKXFUKSNYdXUuZmBsNFxxRTlpTmBVI21BL0dwKGBscUxSW15fPnRrcj9mNGYtU2ZWP14zY2khJE4zMUlxIyYqTSorLiY/KlhCOmk6cmBVV1ZMa3R1ODprS1NVNVtIP21Xb1BBRFwpX1JoPENHbWI2XjkuKlBpaVhjRWVSaHEsaC9DXGVeRiolWl5aYTUmYk1WX25EWzFhK2ZmalE4JnVYOFJkOm9qMTglXEY3WFtQKGxNPTtJOCwsJ1YpMzxcMklRS1pJVF5sPlFtP1kvO2drbUVCVXAiOTkrdEhZUiJKWGolJjV0bysqRFNIUVlmTjRraFU/NyFMTD1kWzBYPSRwYGZYIWQhczwmRjRlNWFacWFCaG9bQUEoS1ZmM2VzUUUnPSdNRzxLLUxqJHNHMVNScXM9MnU/bWxcJjMxcEZfKjpkQSwrLj1JTlQrMFBNXF1xUShHSltoZ10zcjsqIkU7clFlLC9CZGVOWEoiYDtOc3FEc21pdFxmZnNAV1tjO2tUUVBuWlk2KkNCWilNKTBJREM6Qm0/UCVMRjRGYm9FOjdHJEouPlBPM1pGSGNyRy44X1xUOUY1SklBO0RYMF5jSF0hKGB1QylmcmdoX0ZuNip1bmMrPUVXNjBIMGEvZERbLm9zaT9ZJWssLz9LLDU7PE1QIW03YmJHTicjUVIjKCFPWUlqLUpeblpPOW1qNTUhQi9oQWkoXlc1I0pYWCpNJm5YazpqYzQxIjo+KCxjPittM09nOmxpWFciNCJyJCpvcU9OYkBANEAyQiJkT0JkcCc4QCZnMScvOjUmVSQpbmBzVSlqSGxmKjFhLDE2WEZyXEBYZSVqQD81YVJaIiJKdU51Y2liKXEjanQydHR1ME9JZnNPXDVrLVFYczEpaUlFRjNFOEA5YWdNSDRGRkElISJBOD9TMFNxQ1RmXjhydFQ4VFxvcTVNYEUnRTlBZVZNOFBvcydLWVxUIkY6NjpRQz1vTiVYM2VXLEAoUmxTYjVuJiVxSFtnbFEtXzdIR3NVWF5cRiYpRkVNX1hnXWZCbk1sRjgmLFo9I2ooYEhzL0tgImQrVTd1WzZJXnNsVCFGbCE4b1hnTG0sIWNGNjVTSnI8aENuI21TS14+JFtwIjFwWlZSciQuLmhbPXU7MjlPZ2xYNWFsSTFZK0c8TUJKVi4jUm9sZm9rWmZFNyhYOyg9OGFNKmhta0xfM15RT1w/LS1GRjNYIlxgTnQpbWM7Ojk2SVBZMitKJitNUVtoXTooX1c0RkMhMSk3QzZWbDQ9UidXT0U7PXQhMEsrMSQpKFtxVFlyN09haCRRJl8wZGI6JG1dI2sySllDYkg1OyQ0NGxmRFJRWmZMS1BkN1tDUVkmS10majBPO1FmXiEqblcxPkFGQCgnbHFFXltbVExpP2JlIltxJ2siTEpZZTM/bE91JkRSN2RVL1g8S208U1VKaVhAaHM/N0MuTkIwJz9bJCQyaS8wUTs2Slo9bjM/SzEjMClxMk08cFslU2k4JUc/K01FOU5zI1EiazdtOjFFKC1NMUY7PzwkcVpDO2NhKGwhYDNEb2g4LyUlRThFamlCK2lQLDhvM2lcWVBvTl8pS1tiMj8vUDBxNC4mciE9V0hlVEpMYztvX0U7Iyo3PWpfckUnSydaM0IxU1U/WUVNQlkpIj9UX0RYXFZmX0RTJ3BqKD9caG5NQUVQQTlQPCIlMVZfJktJOEVZaVBCcENJTzo4RURvaEUtZ0ZHVS5yZy44ZyUnPGRSTWc2JTdHSCs0KElZcF8+Mi5odGlfSTEpV0pZZzhJPUA+IlsvYDZyNl1ZTyteZnRkTjRHbWdHdVxRbllbYV0xL0syOydjXkFdRGJfZFBZY05gaHRJKyU9WjtCZjlgXDVjUnJZc0guOmhSKThnLj9acERoRGk5OjF1Y0NrcH4+ZW5kc3RyZWFtCmVuZG9iagoxMiAwIG9iago8PAovRmlsdGVyIFsgL0FTQ0lJODVEZWNvZGUgL0ZsYXRlRGVjb2RlIF0gL0xlbmd0aCAxMTA2Cj4+CnN0cmVhbQpHYXRuJWdNWWI4JjtLWkgnYFYvRi1QRj5ZOyhSZTE8ZyJATCRsPWNSTVpVS0NMYiEwUSpnR0wyV1RfNkRRNSFvYWRAZ21tPixJVEE0Iz9lSEwpXkRhJVRgViUnWWwtOWdZV205TE5Faz0zISVIU0hxXG5FSFlmU3QxPDkoY2E/cFkzOj9bSDZtQW41IjpwWEpCWzkuciVuSyNwcHFBP0Y+OG1xTSxrOU9JbU4tcjkjbXJnIzlUaFdpQWEzZF04JUhGZDxyU15RKS0rc0RNZ21TblVabWFgS1Y9dTMqJyJKSDZhLFQ5cmo1bWhWX1ktIlxTLktDI0FqKyora0hxW0hPJnBmYGMha0NbalpgZlVfaSRyOUROSzw5cVYoZkQ3KXRLdWpzPGRoIlRhZUkxQEtcWFNhRitzZzpRZmpIazNOWSZHa2xUNS8lPidNUydJOlBnJSctZWppa09fNlpoJDFDT0smQDgpIlByWXAnL285Uid1R1IqLV5wYiZUQzJPcFA5TERbPEkmYzQtSXMyJUNnOzlrJWtCJzNrOzA/aHNEPi4qT3AmdDVJaWIuKFMoRFElWSxLZ2hpN09Ya3R0Y14tdW0rWjYtJSlrZ1hoOVdFXi5MZCQnT0paZ0o6OW8+ZHNGLFAxPEdVPmpub0k1MTtbYiZAaTVxTDc4aypKRSxEOXBbaDAkTidJSEtpI0A5NUlMay8qKSguUGZCNCwxLEJeTFpPa1dAJyszI19TNFxuVy4/MT5BI1dIMWVPIl0hMzttRTMsJGErLkppQjdLIW4/MnNIPFA2Z1tuc14jaThrUmZfRFNfIzU0M0hycWktQz9BKW00bmonaVFDXTRZKzduV1htN0gvMjdyJyw/Ij9nXyooalVkOD80KyhtbFU4Wm8vaWRWZ3MnL1ElNGsoUkVZMXQuMTBCWlZvWWwjTzNHM2k+dDokYkldNjg4X0ooJmVlPFljXT4jWDghZnQ8TUNmT2o+R3JGTy5ZbUVxWjBdMzFUKW1HPjVuRCpxKWpdIWZBQztcWywiNitrSGVKVmxMX1ROYjpuVVpBUzJPOExWaElTTC0rRFYkblknO1xNbkYsUF9iZS8/MTdlXVIxPFtObHNgNTFJb3RwQ0BjPiRnblElSWRLLV8xazIuZEg4TWstZ0w2aCRIOUtfLGEoJTF0RjlKc2MiWi5RSiJMTW5JMWBVVD9adF1kOmNMMiRQQUhnLGFnIy5Vc2k5WWpAaCs+ZkBWVjtpcWNSdWdNYEsmKEE2X0BbIztyI1o3ZEY2PF82bTZPL3JENlEjQ2JfUWxXSTwsXGVkX0lYISZRbCdmZnJIT1tMVTNuOiQ+MzwrZ0lrU0NGYS43Yk9Pb0UlcWRjOy8jajVANFlPZ1dSTVwlTm84YFlgXCt0bnJCZENsOjk3ciE5Tjtha1EoQVp1MHIzRE9CZE9TO0M0MlByYWUhQWJIR3NLIiw2Z203UXFRQWZ+PmVuZHN0cmVhbQplbmRvYmoKeHJlZgowIDEzCjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDA2MSAwMDAwMCBuIAowMDAwMDAwMTIyIDAwMDAwIG4gCjAwMDAwMDAyMjkgMDAwMDAgbiAKMDAwMDAwMDM0MSAwMDAwMCBuIAowMDAwMDAwNDUxIDAwMDAwIG4gCjAwMDAwMDA1MjggMDAwMDAgbiAKMDAwMDAwMDczMyAwMDAwMCBuIAowMDAwMDAwOTM4IDAwMDAwIG4gCjAwMDAwMDEwMDcgMDAwMDAgbiAKMDAwMDAwMTI4NyAwMDAwMCBuIAowMDAwMDAxMzUzIDAwMDAwIG4gCjAwMDAwMDQ5MDEgMDAwMDAgbiAKdHJhaWxlcgo8PAovSUQgCls8YThmYjE3ZmU4ZDIyMzdhZmRjOGNhYjY1MGZmNzM0MGI+PGE4ZmIxN2ZlOGQyMjM3YWZkYzhjYWI2NTBmZjczNDBiPl0KJSBSZXBvcnRMYWIgZ2VuZXJhdGVkIFBERiBkb2N1bWVudCAtLSBkaWdlc3QgKG9wZW5zb3VyY2UpCgovSW5mbyA5IDAgUgovUm9vdCA4IDAgUgovU2l6ZSAxMwo+PgpzdGFydHhyZWYKNjA5OQolJUVPRgo=";
  var bin = atob(b64);
  var arr = new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
  var blob = new Blob([arr],{type:'application/pdf'});
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = 'CNN_Reference.pdf';
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}