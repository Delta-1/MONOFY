import {readFile,writeFile} from 'node:fs/promises';

const page='dist/index.html';
let html=await readFile(page,'utf8');
const one=(old,next)=>{
  if(html.split(old).length!==2)throw Error('Classic zoom marker not found: '+old);
  html=html.replace(old,()=>next);
};
const start=html.indexOf('        let currentZoom = 1;');
const end=html.indexOf('        // Page Tracker',start);
if(start<0||end<0)throw Error('Classic zoom code not found');
const endMarker=html.lastIndexOf('        // ==========================================',end);
html=html.slice(0,start)+`
        let currentZoom = 1;
        let _zoomFlashTimer = null;
        const maxZoom = 3;
        const clampZoom = val => Math.max(window.matchMedia('(max-width: 1023px)').matches ? .30 : .40, Math.min(val,maxZoom));
        function changeZoom(delta) { setZoom(currentZoom + delta); }

        function zoomFocusAt(canvas, x, y) {
            const sheet = canvas.querySelector('#print-area');
            if (!sheet) return null;
            const direct = document.elementFromPoint(x,y)?.closest('.a4-page');
            let best = direct && sheet.contains(direct) ? direct : null;
            if (!best) {
                let dist = Infinity;
                for (const candidate of sheet.querySelectorAll('.a4-page')) {
                    const r = candidate.getBoundingClientRect();
                    if (!r.width || !r.height) continue;
                    const dy = Math.max(r.top-y,0,y-r.bottom);
                    if (dy < dist) { dist = dy; best = candidate; }
                    if (dy === 0) break;
                }
            }
            const el = best || sheet;
            const r = el.getBoundingClientRect();
            return r.width && r.height ? { el, x:(x-r.left)/r.width, y:(y-r.top)/r.height } : null;
        }

        function flashZoomPanel() {
            const panel = document.getElementById('zoom-panel');
            if (!panel) return;
            panel.classList.add('float-ctrl-flash');
            clearTimeout(_zoomFlashTimer);
            _zoomFlashTimer = setTimeout(() => panel.classList.remove('float-ctrl-flash'),1200);
        }

        function setZoom(val, gesture = null) {
            if (!Number.isFinite(val)) return;
            const canvas = document.getElementById('main-canvas');
            const rect = canvas?.getBoundingClientRect();
            const x = gesture?.x ?? (rect ? rect.left+canvas.clientWidth/2 : 0);
            const y = gesture?.y ?? (rect ? rect.top+canvas.clientHeight/2 : 0);
            const focus = gesture?.focus ?? (rect?.width && rect?.height ? zoomFocusAt(canvas,x,y) : null);
            const next = clampZoom(val);
            if (Math.abs(next-currentZoom) > 0.0001) {
                currentZoom = next;
                document.documentElement.style.setProperty('--doc-zoom', currentZoom);
                document.getElementById('zoom-level-text').textContent = Math.round(currentZoom*100)+'%';
            }
            if (focus?.el.isConnected && canvas?.contains(focus.el)) {
                // Re-read the actual page rectangle after layout. Centering, fixed padding
                // and natural scroll clamps mean scrollLeft alone is not a page coordinate.
                const r=focus.el.getBoundingClientRect();
                canvas.scrollLeft += r.left + focus.x*r.width - x;
                canvas.scrollTop += r.top + focus.y*r.height - y;
            }
            if (!gesture) flashZoomPanel();
        }

        function initPinchZoom() {
            const canvas = document.getElementById('main-canvas');
            const sheet = canvas?.querySelector('#print-area');
            if (!sheet) return;
            const label = document.getElementById('zoom-level-text');
            let gesture=null, pending=null, frame=0;
            const metrics = (a,b) => ({
                x:(a.clientX+b.clientX)/2,
                y:(a.clientY+b.clientY)/2,
                distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
            });
            const scaleAt = point => clampZoom(gesture.zoom*point.distance/gesture.distance);
            const draw = () => {
                frame=0;
                if (!gesture || !pending) return;
                const scale=scaleAt(pending);
                // CSS zoom reflows and repaints every page. During the gesture,
                // transform the sheet visually without reflowing the document.
                const dx=(pending.x-gesture.x)/gesture.zoom, dy=(pending.y-gesture.y)/gesture.zoom;
                sheet.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+(scale/gesture.zoom)+')';
                const percent=Math.round(scale*100)+'%';
                if (label.textContent!==percent) label.textContent=percent;
            };
            const finish = event => {
                if (!gesture) return;
                if (event.type === 'touchend' && gesture.ids.every(id => Array.from(event.touches).some(t=>t.identifier===id))) return;
                if (frame) cancelAnimationFrame(frame);
                frame=0;
                const finalPoint=event.type==='touchend' ? pending : null;
                const finalZoom=finalPoint ? scaleAt(finalPoint) : gesture.zoom;
                const focus=gesture.focus;
                sheet.style.removeProperty('transform');
                sheet.style.removeProperty('transform-origin');
                sheet.classList.remove('monofy-pinching');
                gesture=pending=null;
                // One layout pass, after the fingers lift; the real layout keeps
                // native pan and selection working and the focal point in place.
                if (finalPoint) setZoom(finalZoom,{x:finalPoint.x,y:finalPoint.y,focus});
                label.textContent=Math.round(currentZoom*100)+'%';
                flashZoomPanel();
            };
            canvas.addEventListener('touchstart',event=>{
                if (gesture || event.touches.length!==2 || !event.cancelable) return;
                const [a,b]=Array.from(event.touches);
                if (!canvas.contains(a.target)||!canvas.contains(b.target)) return;
                if ([a,b].some(t=>t.target.closest?.('#floating-controls'))) return;
                const point=metrics(a,b);
                if (point.distance<8) return;
                const rect=sheet.getBoundingClientRect();
                if (!rect.width||!rect.height) return;
                event.preventDefault();
                gesture={ids:[a.identifier,b.identifier],focus:zoomFocusAt(canvas,point.x,point.y),
                    ...point,zoom:currentZoom};
                sheet.style.transformOrigin=((point.x-rect.left)/rect.width*100)+'% '+((point.y-rect.top)/rect.height*100)+'%';
                sheet.classList.add('monofy-pinching');
            },{passive:false});
            canvas.addEventListener('touchmove',event=>{
                if (!gesture) return;
                const list=Array.from(event.touches);
                const [a,b]=gesture.ids.map(id=>list.find(t=>t.identifier===id));
                if (!a||!b) return;
                if (event.cancelable) event.preventDefault();
                pending=metrics(a,b);
                if (!frame) frame=requestAnimationFrame(draw);
            },{passive:false});
            canvas.addEventListener('touchend',finish,{passive:true});
            canvas.addEventListener('touchcancel',finish,{passive:true});
        }

`+html.slice(endMarker);

one('            if (!isMobileViewport() && !magnifierEnabled) return;',
    '            if (!magnifierEnabled) return; // Typing must not override an explicit pinch or zoom button.');
one('</head>',"<style id=\"monofy-focal-zoom\">\n        @media screen {\n            #main-canvas { overflow-anchor: none; }\n            #print-area { transition: none; }\n            #print-area.monofy-pinching { will-change: transform; }\n        }\n        </style>\n"+'</head>');
one('src="dock-mobile.js?v=1"','src="dock-mobile.js?v=focal-1"');
await writeFile(page,html);

const dock='dist/dock-mobile.js';
const dockSource=await readFile(dock,'utf8');
if(!dockSource.includes('        canvas.scrollLeft=0;'))throw Error('Classic fit-to-width marker not found');
await writeFile(dock,dockSource.replace('        canvas.scrollLeft=0;\n',''));
const sw='dist/sw.js';
const swSource=await readFile(sw,'utf8');
if(!swSource.includes('monofy-cache-isolated-save-1'))throw Error('Classic cache marker not found');
await writeFile(sw,swSource.replace('monofy-cache-isolated-save-1','monofy-cache-focal-zoom-2').replace("'dock-mobile.js?v=1'","'dock-mobile.js?v=focal-1'"));

