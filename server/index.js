const express = require('express')
const axios = require('axios')
const cheerio = require('cheerio')
const cors = require('cors')
const RSS = require('rss')
const fs = require('fs')
const path = require('path')

const app = express()
app.use(cors())
app.use(express.json())

// metadata fetcher
app.get('/api/metadata', async (req,res)=>{
  const {url} = req.query
  if(!url) return res.status(400).json({error:'missing url'})
  try{
    const r = await axios.get(url, {timeout:5000, headers:{'User-Agent':'ai-links-bot/1.0 (github)'}})
    const $ = cheerio.load(r.data)
    const title = $('meta[property="og:title"]').attr('content') || $('title').text() || ''
    const description = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || ''
    let icon = ''
    const ico = $('link[rel="icon"]').attr('href') || $('link[rel="shortcut icon"]').attr('href')
    if(ico){ try{ icon = new URL(ico, url).toString() }catch(e){} }
    return res.json({title,description,icon})
  }catch(err){
    return res.status(500).json({error: 'fetch failed'})
  }
})

// RSS generator
app.get('/api/rss', async (req,res)=>{
  const linksPath = path.join(__dirname,'..','public','links.json')
  let links = []
  try{ links = JSON.parse(fs.readFileSync(linksPath,'utf8')) }catch(e){}
  const feed = new RSS({title:'AI 网站汇总', feed_url: `${req.protocol}://${req.get('host')}/api/rss`, site_url: `${req.protocol}://${req.get('host')}`})
  links.forEach(l=>{ feed.item({ title: l.name, description: l.desc || '', url: l.url }) })
  const xml = feed.xml({indent:true})
  res.type('application/xml').send(xml)
})

const port = process.env.PORT || 3000
app.listen(port, ()=>console.log('Server running on', port))