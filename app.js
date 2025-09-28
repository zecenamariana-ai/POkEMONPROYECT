// ===== Config =====
const API = 'https://pokeapi.co/api/v2/pokemon/';
const FAVORITES_KEY = 'pokedex_favs';

// ===== Estado =====
let FAVORITES = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');

// ===== Helpers =====
const els = {
  form: document.getElementById('searchForm'),
  input: document.getElementById('searchInput'),
  load20: document.getElementById('loadFirst20'),
  clearBtn: document.getElementById('clearResults'),
  resultGrid: document.getElementById('resultGrid'),
  resultEmpty: document.getElementById('resultEmpty'),
  favGrid: document.getElementById('favGrid'),
  favEmpty: document.getElementById('favEmpty'),
  modeNote: document.getElementById('modeNote'),
};

const toTitle = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
const dmToM = dm => (dm / 10).toFixed(1);
const hgToKg = hg => (hg / 10).toFixed(1);
const isFav = id => FAVORITES.includes(id);
const saveFavs = () => localStorage.setItem(FAVORITES_KEY, JSON.stringify(FAVORITES));

function statLabel(name){
  const map = {hp:'HP','attack':'Ataque','defense':'Defensa','special-attack':'At. Esp.','special-defense':'Def. Esp.','speed':'Velocidad'};
  return map[name] || toTitle(name);
}

function typeChips(types){
  const wrap = document.createElement('div');
  wrap.className = 'pokemon-card__badges';
  types.forEach(t => {
    const s = document.createElement('span');
    s.className = 'badge';
    s.dataset.type = t.type.name;
    s.textContent = toTitle(t.type.name);
    wrap.appendChild(s);
  });
  return wrap;
}

// ===== Fetch =====
async function fetchOne(query){
  const q = String(query).trim().toLowerCase();
  const res = await fetch(API + q);
  if(!res.ok) throw new Error('Pokémon no encontrado');
  return await res.json();
}
async function fetchFirstPage(limit=20, offset=0){
  const res = await fetch(`${API}?limit=${limit}&offset=${offset}`);
  if(!res.ok) throw new Error('No se pudo obtener la lista');
  const page = await res.json();
  const details = await Promise.all(page.results.map(p => fetch(p.url).then(r => r.json())));
  return details;
}

// ===== Render =====
function clearGrid(grid){ grid.innerHTML=''; }
function showEmpty(pEl, show){ pEl.hidden = !show; }
function renderList(grid, list){ clearGrid(grid); list.forEach(p => grid.appendChild(renderCard(p))); }

function renderCard(p){
  const card = document.createElement('article'); card.className = 'pokemon-card' + (isFav(p.id) ? ' pokemon-card--favorite' : '');
  const top = document.createElement('div'); top.className='pokemon-card__top';
  const name = document.createElement('h3'); name.className='pokemon-card__name'; name.textContent = `${toTitle(p.name)} #${p.id}`;
  const favBtn = document.createElement('button'); favBtn.className='pokemon-card__favbtn'; favBtn.type='button';
  favBtn.setAttribute('aria-pressed', String(isFav(p.id)));
  favBtn.title = isFav(p.id)?'Quitar de favoritos':'Agregar a favoritos';
  favBtn.setAttribute('aria-label', favBtn.title);
  favBtn.textContent = isFav(p.id)?'★':'☆';
  favBtn.addEventListener('click', ()=>{
    if(isFav(p.id)) FAVORITES = FAVORITES.filter(x => x !== p.id); else FAVORITES.push(p.id);
    saveFavs();
    // Update UI
    favBtn.setAttribute('aria-pressed', String(isFav(p.id)));
    favBtn.textContent = isFav(p.id) ? '★' : '☆';
    favBtn.title = isFav(p.id)?'Quitar de favoritos':'Agregar a favoritos';
    favBtn.setAttribute('aria-label', favBtn.title);
    card.classList.toggle('pokemon-card--favorite', isFav(p.id));
    renderFavorites();
  });
  top.append(name, favBtn);

  const imgWrap = document.createElement('div'); imgWrap.className='pokemon-card__imagewrap';
  const img = document.createElement('img'); img.className='pokemon-card__image';
  const official = p.sprites?.other?.["official-artwork"]?.front_default;
  img.src = official || p.sprites?.front_default || ''; img.alt = `Imagen de ${toTitle(p.name)}`; imgWrap.appendChild(img);

  const badges = typeChips(p.types);

  const meta = document.createElement('div'); meta.className='pokemon-card__meta';
  const altura=document.createElement('span'); altura.textContent=`Altura: ${dmToM(p.height)} m`; const peso=document.createElement('span'); peso.textContent=`Peso: ${hgToKg(p.weight)} kg`; meta.append(altura, peso);

  const statsWrap = document.createElement('div'); statsWrap.className='pokemon-card__stats';
  p.stats.forEach(s=>{
    const row=document.createElement('div'); row.className='stat';
    const label=document.createElement('span'); label.className='stat__name'; label.textContent=statLabel(s.stat.name);
    const barWrap=document.createElement('div'); barWrap.className='stat__barwrap';
    const bar=document.createElement('span'); bar.className='stat__bar';
    setTimeout(()=>{ const value=s.base_stat; const barW=Math.max(8, Math.min(100, Math.round((value/180)*100))); bar.style.width=barW+'%'; }, 50);
    const num=document.createElement('span'); num.textContent=s.base_stat;
    barWrap.appendChild(bar); row.append(label, barWrap, num); statsWrap.appendChild(row);
  });

  card.append(top, imgWrap, badges, meta, statsWrap);
  return card;
}

// ===== Eventos =====
async function onSearch(e){ e.preventDefault(); const q=els.input.value.trim(); if(!q) return; try{ els.modeNote.textContent = 'Buscando...'; const p=await fetchOne(q); renderList(els.resultGrid,[p]); showEmpty(els.resultEmpty,false); els.modeNote.textContent=''; }catch(err){ clearGrid(els.resultGrid); showEmpty(els.resultEmpty,true); els.resultEmpty.textContent='No se encontró el Pokémon. Prueba con otro nombre o ID.'; els.modeNote.textContent=''; } }
async function onLoad20(){ try{ els.modeNote.textContent='Cargando 20 iniciales...'; const list=await fetchFirstPage(20,0); renderList(els.resultGrid, list); showEmpty(els.resultEmpty,false); els.modeNote.textContent=''; }catch(err){ clearGrid(els.resultGrid); showEmpty(els.resultEmpty,true); els.resultEmpty.textContent='No se pudieron cargar los 20 iniciales.'; els.modeNote.textContent=''; } }
function onClear(){ clearGrid(els.resultGrid); showEmpty(els.resultEmpty,true); els.resultEmpty.textContent='No hay resultados todavía. Usa la búsqueda o carga los 20 iniciales.'; }
async function renderFavorites(){ clearGrid(els.favGrid); if(FAVORITES.length===0){ els.favEmpty.hidden=false; return;} els.favEmpty.hidden=true; const details = await Promise.all(FAVORITES.map(id=>fetchOne(id).catch(()=>null))); details.filter(Boolean).forEach(p=>els.favGrid.appendChild(renderCard(p))); }

document.addEventListener('DOMContentLoaded', async ()=>{
  showEmpty(els.resultEmpty, true);
  els.form.addEventListener('submit', onSearch);
  els.load20.addEventListener('click', onLoad20);
  els.clearBtn.addEventListener('click', onClear);
  renderFavorites();
  // Auto-cargar 20 al iniciar
  await onLoad20();
});
