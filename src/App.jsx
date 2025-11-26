import React, {useEffect, useState} from 'react'
import axios from 'axios'

function useLocal(key, init){
  const [s, setS] = useState(()=>{ try{ const v = localStorage.getItem(key); return v ? JSON.parse(v) : init }catch(e){ return init } })
  useEffect(()=>{ localStorage.setItem(key, JSON.stringify(s)) },[key,s])
  return [s, setS]
}

function Header({q, setQ, importJson, exportJson}){
  return (
    <header className="header">
      <h1>AI 网站汇总</h1>
      <div className="controls">
        <input placeholder="搜索网站/描述/标签..." value={q} onChange={e=>setQ(e.target.value)} />
        <button onClick={exportJson}>导出</button>
        <label className="import-btn">导入<input type="file" accept="application/json" style={{display:'none'}} onChange={importJson} /></label>
      </div>
    </header>
  )
}

function TagBar({tags, active, setActive}){
  return (
    <div className="tagbar">
      <button className={active===null? 'tag active':'tag'} onClick={()=>setActive(null)}>全部</button>
      {tags.map(t=> (<button key={t} className={active===t? 'tag active':'tag'} onClick={()=>setActive(active===t?null:t)}>{t}</button>))}
    </div>
  )
}

function LinkCard({l, toggleFav, isFav, fetchMeta}){
  return (
    <article className="card">
      <div className="meta">
        <h3><a href={l.url} target="_blank" rel="noopener noreferrer">{l.name}</a></h3>
        <p>{l.desc || ''}</p>
        <div className="tagwrap">{(l.tags||[]).map(t=> <span key={t} className="tag small">{t}</span>)}</div>
      </div>
      <div className="actions">
        <button onClick={()=>toggleFav(l.url)}>{isFav? '★':'☆'}</button>
        <button onClick={()=>fetchMeta(l.url)}>抓取</button>
      </div>
    </article>
  )
}

export default function App(){
  const [links, setLinks] = useState([])
  const [q, setQ] = useState('')
  const [activeTag, setActiveTag] = useState(null)
  const [favs, setFavs] = useLocal('ai_links_favs', {})

  useEffect(()=>{ axios.get('/links.json').then(r=>setLinks(r.data)).catch(()=>{}) },[])

  const tags = Array.from(new Set(links.flatMap(l=>l.tags||[]))).sort()

  function toggleFav(url){
    setFavs(prev=>{ const n = {...prev}; if(n[url]) delete n[url]; else n[url]=true; return n })
  }

  function exportJson(){
    const data = {links, favs}
    const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'})
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ai-links-export.json'; a.click();
  }

  async function importJson(e){
    const f = e.target.files[0]; if(!f) return
    const text = await f.text(); try{ const obj = JSON.parse(text); if(obj.links) setLinks(obj.links); if(obj.favs) setFavs(obj.favs); }catch(err){ alert('导入失败：非合法 JSON') }
  }

  async function fetchMeta(url){
    try{
      const r = await axios.get('/api/metadata', {params:{url}})
      const meta = r.data || {}
      setLinks(prev=> prev.map(l=> l.url===url ? {...l, desc: meta.description||l.desc, icon: meta.icon||l.icon } : l))
    }catch(e){ console.error(e); alert('抓取失败') }
  }

  const ql = q.trim().toLowerCase()
  const filtered = links.filter(l=>{
    if(activeTag && !(l.tags||[]).includes(activeTag)) return false
    if(!ql) return true
    return (l.name||'').toLowerCase().includes(ql) || (l.desc||'').toLowerCase().includes(ql) || (l.tags||[]).join(' ').toLowerCase().includes(ql)
  })

  return (
    <div className="app">
      <Header q={q} setQ={setQ} importJson={importJson} exportJson={exportJson} />
      <main>
        <TagBar tags={tags} active={activeTag} setActive={setActiveTag} />
        <section className="list">
          {filtered.map(l=> <LinkCard key={l.url} l={l} toggleFav={toggleFav} isFav={!!favs[l.url]} fetchMeta={fetchMeta} />)}
          {filtered.length===0 && <p className="empty">没有匹配结果。</p>}
        </section>
      </main>
    </div>
  )
}