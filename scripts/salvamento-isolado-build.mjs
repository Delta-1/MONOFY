import {readFile,writeFile} from 'node:fs/promises';
const path='dist/index.html';
let html=await readFile(path,'utf8');
function one(old,value){
 if(html.split(old).length!==2)throw Error('Ponto de salvamento clássico mudou: '+old);
 html=html.replace(old,()=>value);
}
function block(start,end,value){
 const at=html.indexOf(start), last=html.indexOf(end,at+start.length);
 if(at===-1||last===-1)throw Error('Fluxo de salvamento ausente: '+start);
 html=html.slice(0,at)+value+'\n\n        '+html.slice(last);
}
// All local writers target the open ID; history order is only presentation.
one("        const _syncTimers = {};",`        const _syncTimers = Object.create(null);
        let monofyOpenHistoryId = null;
        let monofySaveEpoch = 0;
        function monofyChangeHistoryId(id) {
            for(const key of Object.keys(_syncTimers)){clearTimeout(_syncTimers[key]);delete _syncTimers[key];}
            monofySaveEpoch++;
            monofyOpenHistoryId = id ?? null;
            window.monofySelectResearchProject?.(monofyOpenHistoryId);
        }
        function monofyCurrentHistoryEntry() {
            if (!monofyOpenHistoryId) return null;
            const matches=state.history.filter(doc=>doc.id===monofyOpenHistoryId);
            return matches.length===1?matches[0]:null;
        }
        function monofyUpdateCurrentEntry(fields) {
            const doc=monofyCurrentHistoryEntry();
            if(!doc)return null;
            const next={...doc,...structuredClone(fields)};
            const history=state.history.map(item=>item===doc?next:item);
            localStorage.setItem('monografia_history',JSON.stringify(history));
            state.history=history;
            return next;
        }
        function monofyFlushPending() {
            for(const id of Object.keys(_syncTimers))syncSectionFromDOM(id);
        }`);
one("            if (immediate) { syncSectionFromDOM(sectionId); return; }\n            clearTimeout(_syncTimers[sectionId]);\n            _syncTimers[sectionId] = setTimeout(() => syncSectionFromDOM(sectionId), 500);",`            clearTimeout(_syncTimers[sectionId]);
            if (immediate) { syncSectionFromDOM(sectionId); return; }
            const epoch = monofySaveEpoch;
            _syncTimers[sectionId] = setTimeout(() => {
                if(epoch===monofySaveEpoch)syncSectionFromDOM(sectionId);
            }, 500);`);
one("        function syncSectionFromDOM(sectionId) {\n            clearGhostSuggestion();",`        function syncSectionFromDOM(sectionId, persist = true) {
            clearTimeout(_syncTimers[sectionId]);
            delete _syncTimers[sectionId];
            clearGhostSuggestion();`);
one('            const chunks = Array.from(document.querySelectorAll(`.apa-content[data-section-id="${sectionId}"]`)).map(el => el.innerHTML);','            const escaped=CSS.escape(sectionId);\n            const chunks = Array.from(document.querySelectorAll(`.apa-content[data-section-id="${escaped}"]`)).map(el => el.innerHTML);\n            if (!chunks.length) return;');
one('            const titleEl = document.querySelector(`[data-section-title="${sectionId}"]`);','            const titleEl = document.querySelector(`[data-section-title="${escaped}"]`);');
one(`            if (state.history.length > 0) {
                state.history[0].sections = state.generatedSections;
                state.history[0].references = state.references;
                state.history[0].cover = captureCoverFields();
                localStorage.setItem('monografia_history', JSON.stringify(state.history));
            }`,`            if(persist)monofyUpdateCurrentEntry({sections:state.generatedSections,references:state.references,cover:captureCoverFields()});`);
block("        function saveCurrentWork() {","function renderSections() {",`        function saveCurrentWork() {
            state.generatedSections.forEach(s => syncSectionFromDOM(s.id,false));
            const title = document.getElementById('in-title').value || 'Monografia';
            const fields={sections:state.generatedSections,references:state.references,title,
                watermarkRemoved:state.currentDocWatermarkRemoved,cover:captureCoverFields(),
                logo:state.logoBase64,...slideBundleForSave()};
            let saved;
            try {
                saved=monofyUpdateCurrentEntry(fields);
                if(!saved&&monofyOpenHistoryId){
                    showError('O projeto aberto não está mais no histórico. Abra um projeto antes de salvar.');
                    return;
                }
                if(!saved){
                    saveDocumentToHistory(title,state.generatedSections,state.references);
                    persistCurrentDocMeta();
                }
            } catch(error) {
                showError('Não foi possível salvar neste navegador. Exporte uma cópia antes de sair.');
                return;
            }
            if(saved){try{window.driveSaveProject?.(saved);}catch{}}
            alert('Trabalho salvo no histórico!');
        }`);
block("        function persistCurrentDocMeta() {","function updateWatermarkButtonUI() {",`        function persistCurrentDocMeta() {
            monofyUpdateCurrentEntry({watermarkRemoved:state.currentDocWatermarkRemoved});
        }`);
one(`            // Os slides são salvos JUNTO com o projeto atual (histórico[0]), para que ao abrir
            // um projeto salvo os slides voltem exatamente como estavam.
            if (state.history && state.history.length > 0) {
                Object.assign(state.history[0], slideBundleForSave());
                localStorage.setItem('monografia_history', JSON.stringify(state.history));
            }`,`            monofyUpdateCurrentEntry(slideBundleForSave());`);
one('        function applyDocumentState(doc) {\n            window.monofySelectResearchProject?.(doc.id);',`        function applyDocumentState(doc) {
            monofyFlushPending();
            doc=state.history.find(item=>item.id===doc.id)??doc;
            monofyChangeHistoryId(doc.id);
            doc=structuredClone(doc);`);
one('            const updated = [entry, ...state.history];','            const snapshot=structuredClone(entry);\n            const updated = [snapshot, ...state.history];');
one('            window.monofySelectResearchProject?.(id);','            monofyChangeHistoryId(id);');
one('            try { if (window.driveSaveProject) driveSaveProject(state.history[0]); } catch (_) {}','            try { if (window.driveSaveProject) driveSaveProject(snapshot); } catch (_) {}');
one('        function clearLocalDocumentData() {\n            window.monofySelectResearchProject?.(null);','        function clearLocalDocumentData() {\n            monofyChangeHistoryId(null);');
one('            window.monofySelectResearchProject?.(null);\n            // Pergunta','            // Pergunta');
one("            if (!confirm('Começar um novo projeto em branco? O trabalho atual continua salvo no histórico (se já foi salvo), mas a tela vai limpar para um documento novo.')) return;","            if (!confirm('Começar um novo projeto em branco? O trabalho atual continua salvo no histórico (se já foi salvo), mas a tela vai limpar para um documento novo.')) return;\n            monofyFlushPending();\n            monofyChangeHistoryId(null);");
one('                window.monofyDeleteResearchNotes?.(id);','                if (monofyOpenHistoryId===id)monofyChangeHistoryId(null);\n                window.monofyDeleteResearchNotes?.(id);');
one('        var driveAutosaveFileId = null;', '        var driveAutosaveBusy = false;');
one('            driveAutosaveFileId = null;\n            state.driveAccessToken = null;', '            state.driveAccessToken = null;');
block("        async function saveToGoogleDrive() {","/* Desencorajador de inspeção",`        async function saveToGoogleDrive() {
            if (!state.driveAccessToken || state.isDemo || driveAutosaveBusy || !monofyCurrentHistoryEntry() || !state.generatedSections.length) return;
            driveAutosaveBusy = true;
            const epoch=monofySaveEpoch, token=state.driveAccessToken;
            const active=()=>epoch===monofySaveEpoch&&token===state.driveAccessToken;
            try {
                monofyFlushPending();
                const project=monofyCurrentHistoryEntry();
                if(!project)return;
                const {blob,docTitle}=await buildWordBlob();
                if(!active())return;
                // Include a stable ID: titles can collide or change across projects.
                const fileName='Projeto '+project.id+' (Monofy).docx';
                const existingId=await driveFindFileId(fileName);
                if(!active())return;
                await driveUploadFile(fileName,blob,existingId);
                if(!active())return;
                document.getElementById('drive-save-status-box')?.classList.remove('hidden-state');
                const label=document.getElementById('drive-save-status-text');
                if(label)label.innerText='Última cópia salva às '+new Date().toLocaleTimeString()+'.';
                try{window.driveSaveProject?.(monofyCurrentHistoryEntry());}catch{}
            } catch(err) {
                console.warn('Falha ao salvar no Google Drive',err);
                if(active()&&String(err.message).includes('401'))stopDriveAutosave();
            } finally {
                driveAutosaveBusy=false;
            }
        }`);
one('src="drive-sync.js"','src="drive-sync.js?v=isolated-1"');
await writeFile(path,html);

const drivePath='dist/drive-sync.js';
const drive=await readFile(drivePath,'utf8');
const old='if (doc.driveId !== id) { doc.driveId = id; persistHistory(); }';
if(!drive.includes(old))throw Error('Espelho de projeto não encontrado');
await writeFile(drivePath,drive.replace(old,"var current = state.history.find(function (item) { return item.id === doc.id; });\n            if (current && current.driveId !== id) { current.driveId = id; persistHistory(); }"));

const swPath='dist/sw.js';
const sw=await readFile(swPath,'utf8');
if(!sw.includes('monofy-cache-classic-projects-1'))throw Error('Versão de cache clássico inesperada');
await writeFile(swPath,sw.replace('monofy-cache-classic-projects-1','monofy-cache-isolated-save-1').replace("'drive-sync.js'","'drive-sync.js?v=isolated-1'"));
