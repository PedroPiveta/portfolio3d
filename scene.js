import * as THREE from 'three';

// Procedural, generic car: sampled surfaces, glass, tires and wheel rims.
// A stylized point-cloud model, not a LiDAR scan or a research result.
function makeCar(THREE) {
  const group = new THREE.Group();
  const positions = [], colors = [];
  const pointColor = new THREE.Color();
  let seed = 8127;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const palette = {
    body: 0x9de8d2, glass: 0x559c9d, roof: 0xb8f6df,
    tire: 0x668183, rim: 0xc6ddd6, white: 0xfff4cd,
    red: 0xf28a77, dark: 0x648b86,
  };
  const shells = {
    body: new THREE.MeshBasicMaterial({color:0x1c3b38,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),
    glass: new THREE.MeshBasicMaterial({color:0x11282d,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),
    tire: new THREE.MeshBasicMaterial({color:0x122021,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),
    rim: new THREE.MeshBasicMaterial({color:0x263c3e,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),
  };
  function point(p, color) {
    positions.push(...p);
    pointColor.setHex(palette[color]).multiplyScalar(0.66+0.34*random());
    colors.push(pointColor.r,pointColor.g,pointColor.b);
  }
  // Each patch is sampled regularly as points, with a dark depth-writing surface
  // behind them to keep the front and back of the vehicle readable.
  function patch(n,m,sample,material,color) {
    const vertices=[], indices=[];
    for(let i=0;i<=n;i++) {
      for(let j=0;j<=m;j++) {
        const u=i/n,v=j/m,p=sample(u,v);
        vertices.push(...p);
        point(p,typeof color==='function'?color(u,v,p):color);
      }
    }
    for(let i=0;i<n;i++) for(let j=0;j<m;j++) {
      const a=i*(m+1)+j,b=a+m+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geom.setIndex(indices);
    group.add(new THREE.Mesh(geom,shells[material]));
  }
  function stroke(n,sample,color) {
    for(let i=0;i<=n;i++) point(sample(i/n),color);
  }
  function interpolate(stations,x) {
    let j=0;
    while(j<stations.length-2 && x>stations[j+1][0]) j++;
    const a=stations[j],b=stations[j+1],t=THREE.MathUtils.clamp((x-a[0])/(b[0]-a[0]),0,1);
    return a.slice(1).map((v,i)=>THREE.MathUtils.lerp(v,b[i+1],t));
  }

  // [longitudinal position, half width, body shoulder height, center height]
  const bodySections=[
    [-2.34,.73,.70,.75],[-2.20,.86,.85,.91],[-1.90,.94,.93,1.00],
    [-1.40,.99,.98,1.05],[-.85,.96,1.02,1.08],[0,.94,1.02,1.07],
    [.80,.97,1.01,1.06],[1.42,1.00,.99,1.04],[1.88,.96,.96,1.01],
    [2.18,.88,.88,.92],[2.34,.75,.76,.81]
  ];
  const axles=[-1.45,1.43], wheelY=.44, wheelR=.445, wheelArch=.505;
  function lowerEdge(x) {
    let y=.245;
    for(const axle of axles) {
      const dx=x-axle;
      if(Math.abs(dx)<wheelArch) y=Math.max(y, wheelY+Math.sqrt(wheelArch*wheelArch-dx*dx));
    }
    return y;
  }
  function top(u,v) {
    const x=-2.34+4.68*u,[w,shoulder,mid]=interpolate(bodySections,x);
    const z=(2*v-1)*w*.96;
    return [x,shoulder+(mid-shoulder)*(1-(z/(w*.96))**2),z];
  }
  patch(112,34,top,'body','body');
  for(const side of [-1,1]) {
    function bodySide(u,v) {
      const x=-2.34+4.68*u,[w,shoulder]=interpolate(bodySections,x);
      const low=Math.min(lowerEdge(x),shoulder-.018);
      return [x,THREE.MathUtils.lerp(low,shoulder,v),side*w*(.93+.07*Math.sin(Math.PI*v*.82))];
    }
    patch(116,19,bodySide,'body','body');
    for(const v of [0,.72,1]) stroke(210,u=>bodySide(u,v).map((c,i)=>i===2?c+side*.008:c),'roof');
    // Door line and B/C pillars on each side, placed just above the surface.
    for(const x of [-.86,.30,1.02]) {
      const [w,shoulder]=interpolate(bodySections,x);
      stroke(28,t=>[x+.028*t,.35+(shoulder-.35)*t,side*(w+.016)],'dark');
    }
  }
  // Front and rear bumpers.
  for(const end of [-1,1]) {
    const x=end*2.34,[w,shoulder,topHeight]=interpolate(bodySections,x);
    patch(26,14,(u,v)=>{
      const z=(2*u-1)*w*.96;
      const y=.27+(topHeight-.27)*v;
      return [x-end*.08*Math.abs(2*u-1)**3,y,z];
    },'body','body');
    for(const side of [-1,1]) {
      // Headlights / tail lights.
      patch(16,4,(u,v)=>[x+end*.017,.62+.14*v+.04*u,side*(.42+.31*u)],'body',end<0?'white':'red');
    }
    // A small plate outline, deliberately without an actual plate number.
    for(const v of [0,1]) stroke(23,t=>[x+end*.022,.39+.14*v,(t-.5)*.42],'rim');
    for(const side of [-1,1]) stroke(8,t=>[x+end*.022,.39+.14*t,side*.21],'rim');
    stroke(50,u=>[x+end*.025,.32,(u-.5)*1.27],'dark');
  }
  // Passenger compartment: narrow, curved roof; tinted side windows.
  // [x, roof height, roof half width, base half width]
  const cabin=[
    [-1.20,1.055,.77,.90],[-.92,1.28,.71,.89],[-.56,1.64,.67,.87],
    [-.21,1.76,.68,.87],[.39,1.77,.69,.88],[.76,1.66,.68,.90],
    [1.10,1.39,.73,.92],[1.48,1.02,.86,.92]
  ];
  const cabinStart=-1.20,cabinLength=2.68;
  function roof(u,v) {
    const x=cabinStart+cabinLength*u,[height,w]=interpolate(cabin,x),z=(2*v-1)*w;
    return [x,height-.055*(Math.abs(z)/w)**2,z];
  }
  patch(60,30,roof,'glass',(u,v,p)=>p[0]<-.51||p[0]>.84?'glass':'roof');
  for(const side of [-1,1]) {
    function sideWindow(u,v) {
      const x=cabinStart+cabinLength*u,[height,w,baseW]=interpolate(cabin,x);
      const base=interpolate(bodySections,x)[1]+.015;
      return [x,THREE.MathUtils.lerp(base,height-.055,v),side*THREE.MathUtils.lerp(baseW,w,v)];
    }
    patch(63,15,sideWindow,'glass',(u,v,p)=>{
      return v<.065||v>.91||Math.abs(p[0]-.15)<.048||p[0]<-1.05||p[0]>1.36?'roof':'glass';
    });
    for(const v of [0,1]) stroke(130,u=>sideWindow(u,v).map((c,i)=>i===2?c+side*.012:c),'roof');
    for(const x of [-.85,.15,.91]) stroke(28,t=>sideWindow((x-cabinStart)/cabinLength,t).map((c,i)=>i===2?c+side*.013:c),'roof');
    // Side mirrors.
    patch(12,7,(u,v)=>{
      const a=2*Math.PI*u,b=Math.PI*v;
      return [-.87+.14*Math.cos(a)*Math.sin(b),1.10+.07*Math.cos(b),side*(1.025+.13*Math.sin(a)*Math.sin(b))];
    },'body','body');
  }
  // Four tires, hubs and five-spoke rims, all built from sampled surfaces.
  for(const axle of axles) for(const side of [-1,1]) {
    const outside=side*1.015,inside=side*.755;
    patch(72,10,(u,v)=>{
      const angle=2*Math.PI*u, r=wheelR-.045*(2*v-1)**4;
      return [axle+r*Math.cos(angle),wheelY+r*Math.sin(angle),THREE.MathUtils.lerp(inside,outside,v)];
    },'tire','tire');
    for(const z of [inside,outside]) patch(72,12,(u,v)=>{
      const a=2*Math.PI*u,r=.275+.142*v;
      return [axle+r*Math.cos(a),wheelY+r*Math.sin(a),z+side*.008*Math.sin(Math.PI*v)];
    },'tire','tire');
    // Recessed hub, polished rim outline, spokes.
    const z=outside+side*.016;
    patch(72,6,(u,v)=>{
      const a=2*Math.PI*u,r=.275*v;
      return [axle+r*Math.cos(a),wheelY+r*Math.sin(a),z-side*.025];
    },'rim','dark');
    for(const r of [.068,.275,.305]) stroke(94,u=>[axle+r*Math.cos(2*Math.PI*u),wheelY+r*Math.sin(2*Math.PI*u),z],'rim');
    for(let spoke=0;spoke<5;spoke++) for(let band=-1;band<=1;band++) {
      stroke(17,t=>{
        const angle=spoke*Math.PI*2/5+band*.075,r=.066+.207*t;
        return [axle+r*Math.cos(angle),wheelY+r*Math.sin(angle),z+side*.008];
      },'rim');
    }
  }

  // Bright, round, pixel-sized marks rather than a mesh wireframe.
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=32;
  const ctx=sprite.getContext('2d');
  const gradient=ctx.createRadialGradient(16,16,0,16,16,16);
  gradient.addColorStop(0,'rgba(255,255,255,1)');
  gradient.addColorStop(.63,'rgba(255,255,255,1)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
  const texture=new THREE.CanvasTexture(sprite);
  group.add(new THREE.Points(geom,new THREE.PointsMaterial({
    size:.021, sizeAttenuation:true,map:texture,vertexColors:true,
    alphaTest:.22,transparent:false,depthWrite:true
  })));
  group.rotation.y=.51;
  return group;
}



export function initScene(container) {
  const canvas = container.querySelector('#scene');
  const stage = container.querySelector('#visual-stage');
  const controls = container.querySelector('#scene-controls');
  const hint = container.querySelector('#scene-hint');
  const pause = container.querySelector('#motion-toggle');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Avoid creating a WebGL context if the browser explicitly reports no support.
  if (!window.WebGLRenderingContext) throw new Error('WebGL unavailable');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3,3,2,-2,.1,35);
  camera.position.set(0,3.1,8.3);
  camera.lookAt(0,.81,0);
  const cloud = makeCar(THREE);
  scene.add(cloud);

  // Subtle ground reference, independent of the vehicle's rotation.
  const ground = new THREE.GridHelper(8, 24, 0x527e76, 0x31534f);
  ground.material.transparent = true;
  ground.material.opacity = .22;
  ground.position.y = -.015;
  scene.add(ground);

  let paused = motion.matches;
  let inView = true;
  let frame = 0;
  let lastTime = 0;
  let drag = null;
  let lost = false;

  function draw() {
    if (!lost) renderer.render(scene, camera);
  }
  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  }
  function animate(now) {
    frame = 0;
    if (paused || !inView || document.hidden || lost) return;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 0;
    lastTime = now;
    if (!drag) {
      cloud.rotation.y += dt * .24;

    }
    draw();
    frame = requestAnimationFrame(animate);
  }
  function refresh() {
    stop();
    if (!paused && inView && !document.hidden && !lost) {
      frame = requestAnimationFrame(animate);
    } else if (inView && !document.hidden) {
      draw();
    }
  }
  function syncPause() {
    pause.textContent = paused ? 'Animar' : 'Pausar';
    pause.setAttribute('aria-pressed', String(paused));
    pause.title = paused ? 'Ativar rotação automática' : 'Pausar rotação automática';
  }
  function resize() {
    if (lost) return;
    const {width, height} = stage.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const viewHeight = Math.max(3.7,5.7/aspect);
    camera.left = -viewHeight*aspect/2;
    camera.right = viewHeight*aspect/2;
    camera.top = viewHeight/2;
    camera.bottom = -viewHeight/2;
    camera.updateProjectionMatrix();
    draw();
  }

  pause.addEventListener('click', () => {
    paused = !paused;
    syncPause();
    refresh();
  });
  function rotate(delta) {
    cloud.rotation.y += delta;
    draw();
  }
  container.querySelector('#rotate-left').addEventListener('click', () => rotate(-0.4));
  container.querySelector('#rotate-right').addEventListener('click', () => rotate(0.4));

  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    cloud.rotation.y += (event.clientX - drag.x) * 0.009;
    const elevation = THREE.MathUtils.clamp(camera.position.y + (event.clientY - drag.y)*.018, 1.65, 5.2);
    camera.position.y = elevation;
    camera.lookAt(0,.81,0);
    drag.x = event.clientX;
    drag.y = event.clientY;
    draw();
  });
  function stopDrag(event) {
    if (drag && event.pointerId === drag.id) drag = null;
  }
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('lostpointercapture', stopDrag);

  motion.addEventListener('change', (event) => {
    paused = event.matches;
    syncPause();
    refresh();
  });
  document.addEventListener('visibilitychange', refresh);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      refresh();
    });
    observer.observe(container);
  }
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
    stop();
    container.classList.remove('ready');
    controls.hidden = true;
    hint.textContent = 'Visualização estática';
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    resize();
    container.classList.add('ready');
    controls.hidden = false;
    hint.textContent = 'Arraste para girar.';
    refresh();
  });

  resize();
  container.classList.add('ready');
  controls.hidden = false;
  hint.textContent = 'Arraste para girar.';
  syncPause();
  refresh();
}
