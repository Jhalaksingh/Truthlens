import { useState } from 'react'
import axios from 'axios'

const getTrustColor = (score) => {
  if (score >= 70) return '#4ade80'
  if (score >= 40) return '#fbbf24'
  return '#f87171'
}

const VerdictBadge = ({ prediction }) => {
  const styles = {
    'Likely Real': { bg: '#14532d22', color: '#4ade80', border: '#4ade8044', dot: '#4ade80' },
    'Likely Fake': { bg: '#7f1d1d22', color: '#f87171', border: '#f8717144', dot: '#f87171' },
    'Uncertain':   { bg: '#78350f22', color: '#fbbf24', border: '#fbbf2444', dot: '#fbbf24' },
  }
  const s = styles[prediction] || styles['Uncertain']
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 12px',
      borderRadius:99, fontSize:14, fontWeight:500, background:s.bg, color:s.color,
      border:`0.5px solid ${s.border}` }}>
      <span style={{ width:8, height:8, borderRadius:'50%', background:s.dot, display:'inline-block' }}/>
      {prediction}
    </span>
  )
}

const MeterBar = ({ value, color }) => (
  <div style={{ background:'#0f172a', borderRadius:99, height:8, marginTop:8, overflow:'hidden' }}>
    <div style={{ width:`${value}%`, height:'100%', borderRadius:99, background:color, transition:'width 0.6s ease' }} />
  </div>
)

const Tag = ({ word, color = '#94a3b8' }) => (
  <span style={{ display:'inline-block', background:'#0f172a', border:'0.5px solid #334155',
    borderRadius:6, padding:'3px 10px', fontSize:12, color, margin:'3px 3px 0 0' }}>
    {word}
  </span>
)

const Card = ({ label, children }) => (
  <div style={{ background:'#1e293b', border:'0.5px solid #334155', borderRadius:12, padding:'1rem 1.25rem' }}>
    <div style={{ fontSize:11, color:'#64748b', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:8 }}>{label}</div>
    {children}
  </div>
)

export default function App() {
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState('text')
  const [chatOpen, setChatOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState([
    { role: 'bot', text: 'Namaste! 👋 Main TruthLens AI hoon। News ke baare mein kuch bhi poochho — Hindi ya English mein!' }
  ])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)

  const fetchFromUrl = async () => {
    if (!url.trim()) return
    setFetching(true)
    setError('')
    setResult(null)
    setTitle('')
    try {
      const res = await axios.post('http://127.0.0.1:5000/fetch-url', { url })
      if (res.data.error) { setError(res.data.error) }
      else { setText(res.data.text); setTitle(res.data.title) }
    } catch {
      setError('URL fetch nahi ho saka.')
    } finally { setFetching(false) }
  }

  const fetchYoutube = async () => {
    if (!url.trim()) return
    setFetching(true)
    setError('')
    setResult(null)
    setTitle('')
    try {
      const res = await axios.post('http://127.0.0.1:5000/fetch-youtube', { url })
      if (res.data.error) { setError(res.data.error) }
      else { setText(res.data.text); setTitle(res.data.title) }
    } catch {
      setError('YouTube fetch nahi ho saka.')
    } finally { setFetching(false) }
  }

  const analyze = async () => {
    if (!text.trim()) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await axios.post('http://127.0.0.1:5000/analyze', { text, title })
      if (res.data.error) { setError(res.data.error) }
      else { setResult(res.data) }
    } catch {
      setError('Backend se connect nahi ho pa raha.')
    } finally { setLoading(false) }
  }

  const sendChat = async () => {
    if (!chatInput.trim()) return
    const userMsg = chatInput
    setChatInput('')
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }])
    setChatLoading(true)
    try {
      const res = await axios.post('http://127.0.0.1:5000/chat', {
        message: userMsg,
        article_context: text
      })
      setChatMessages(prev => [...prev, { role: 'bot', text: res.data.reply }])
    } catch {
      setChatMessages(prev => [...prev, { role: 'bot', text: 'Error aa gaya, dobara try karo।' }])
    } finally { setChatLoading(false) }
  }

  const clearChat = async () => {
    await axios.post('http://127.0.0.1:5000/chat/clear')
    setChatMessages([{ role: 'bot', text: 'Chat clear ho gaya! Kuch aur poochho 😊' }])
  }

  const btnStyle = (active) => ({
    background: active ? '#3b82f6' : 'transparent',
    color: active ? 'white' : '#64748b',
    border: `0.5px solid ${active ? '#3b82f6' : '#334155'}`,
    borderRadius: 8, padding: '8px 20px', fontSize: 13, fontWeight: 500, cursor: 'pointer'
  })

  return (
    <div style={{ minHeight:'100vh', background:'#0f172a', color:'#f1f5f9', fontFamily:'system-ui, sans-serif', padding:'2rem 1.5rem' }}>
      <div style={{ maxWidth:800, margin:'0 auto' }}>

        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'2rem' }}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:44, height:44, background:'#3b82f6', borderRadius:10,
              display:'flex', alignItems:'center', justifyContent:'center', fontSize:22 }}>🔍</div>
            <div>
              <h1 style={{ fontSize:28, fontWeight:500, color:'#f1f5f9' }}>TruthLens</h1>
              <p style={{ fontSize:13, color:'#94a3b8', marginTop:2 }}>AI-powered news credibility analyzer</p>
            </div>
          </div>
          <button onClick={() => setChatOpen(!chatOpen)}
            style={{ background:'#6366f1', color:'white', border:'none', borderRadius:10,
              padding:'10px 18px', fontSize:14, fontWeight:500, cursor:'pointer', display:'flex', alignItems:'center', gap:8 }}>
            💬 {chatOpen ? 'Close Chat' : 'AI Chat'}
          </button>
        </div>

        <div style={{ display:'flex', gap:16 }}>
          {/* Main Content */}
          <div style={{ flex:1 }}>

            {/* Mode Toggle */}
            <div style={{ display:'flex', gap:8, marginBottom:'1rem' }}>
              <button style={btnStyle(mode === 'text')} onClick={() => setMode('text')}>📝 Text Paste</button>
              <button style={btnStyle(mode === 'url')} onClick={() => setMode('url')}>🔗 URL se Fetch</button>
              <button style={btnStyle(mode === 'youtube')} onClick={() => setMode('youtube')}>▶️ YouTube</button>
            </div>

            {/* URL Input */}
            {mode === 'url' && (
              <div style={{ display:'flex', gap:8, marginBottom:'1rem' }}>
                <input type="text" value={url} onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://news.example.com/article..."
                  style={{ flex:1, background:'#1e293b', border:'0.5px solid #334155', borderRadius:10,
                    color:'#f1f5f9', fontSize:14, padding:'10px 14px', fontFamily:'inherit' }}/>
                <button onClick={fetchFromUrl} disabled={fetching || !url.trim()}
                  style={{ background: fetching || !url.trim() ? '#334155' : '#6366f1',
                    color: fetching || !url.trim() ? '#64748b' : 'white', border:'none',
                    borderRadius:10, padding:'10px 20px', fontSize:14, fontWeight:500, cursor:'pointer' }}>
                  {fetching ? 'Fetching...' : 'Fetch'}
                </button>
              </div>
            )}

            {/* YouTube Input */}
            {mode === 'youtube' && (
              <div style={{ display:'flex', gap:8, marginBottom:'1rem' }}>
                <input type="text" value={url} onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  style={{ flex:1, background:'#1e293b', border:'0.5px solid #334155', borderRadius:10,
                    color:'#f1f5f9', fontSize:14, padding:'10px 14px', fontFamily:'inherit' }}/>
                <button onClick={fetchYoutube} disabled={fetching || !url.trim()}
                  style={{ background: fetching || !url.trim() ? '#334155' : '#ef4444',
                    color: fetching || !url.trim() ? '#64748b' : 'white', border:'none',
                    borderRadius:10, padding:'10px 20px', fontSize:14, fontWeight:500, cursor:'pointer' }}>
                  {fetching ? 'Loading...' : '▶️ Fetch'}
                </button>
              </div>
            )}

            {/* Title */}
            {title && (
              <div style={{ background:'#1e293b', border:'0.5px solid #334155', borderRadius:10,
                padding:'10px 14px', marginBottom:'1rem', fontSize:14, color:'#94a3b8' }}>
                📰 <span style={{ color:'#f1f5f9', fontWeight:500 }}>{title}</span>
              </div>
            )}

            {/* Textarea */}
            <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)}
              placeholder="Paste a news article here... (Hindi ya English dono chalega)"
              style={{ width:'100%', background:'#1e293b', border:'0.5px solid #334155', borderRadius:12,
                color:'#f1f5f9', fontSize:14, padding:'1rem', resize:'vertical', fontFamily:'inherit', lineHeight:1.6 }}/>

            <button onClick={analyze} disabled={loading || !text.trim()}
              style={{ background: loading || !text.trim() ? '#334155' : '#3b82f6',
                color: loading || !text.trim() ? '#64748b' : 'white', border:'none',
                borderRadius:8, padding:'10px 28px', fontSize:14, fontWeight:500, cursor:'pointer', marginTop:12 }}>
              {loading ? 'Analyzing...' : 'Analyze Article'}
            </button>

            {error && (
              <div style={{ marginTop:16, background:'#7f1d1d22', border:'0.5px solid #f8717144',
                borderRadius:10, padding:'12px 16px', color:'#f87171', fontSize:14 }}>{error}</div>
            )}

            {/* Results */}
            {result && (
              <div style={{ marginTop:'1.5rem', display:'grid', gap:12 }}>

                {/* Language Detected */}
                {result.language && (
                  <Card label="Language Detected">
                    <div style={{ fontSize:16, fontWeight:500 }}>
                      {result.language === 'Hindi' ? '🇮🇳 Hindi' : '🌐 English'}
                    </div>
                  </Card>
                )}

                <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
                  <Card label="Verdict"><VerdictBadge prediction={result.prediction} /></Card>
                  <Card label="Trust score">
                    <div style={{ fontSize:24, fontWeight:500 }}>{result.trust_score}</div>
                    <MeterBar value={result.trust_score} color={getTrustColor(result.trust_score)} />
                  </Card>
                  <Card label="Confidence">
                    <div style={{ fontSize:24, fontWeight:500 }}>{result.confidence}%</div>
                    <MeterBar value={result.confidence} color="#60a5fa" />
                  </Card>
                </div>

                <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
                  <Card label="Sentiment bias">
                    <div style={{ fontSize:18, fontWeight:500 }}>{result.bias}</div>
                    <div style={{ fontSize:12, color:'#64748b', marginTop:4 }}>Score: {result.bias_score}%</div>
                  </Card>
                  <Card label="Clickbait score">
                    <div style={{ fontSize:24, fontWeight:500 }}>{result.clickbait}</div>
                    <MeterBar value={result.clickbait} color="#fbbf24" />
                  </Card>
                  <Card label="Propaganda words">
                    <div style={{ marginTop:4 }}>
                      {result.propaganda_words.length > 0
                        ? result.propaganda_words.map(w => <Tag key={w} word={w} color="#f87171" />)
                        : <span style={{ fontSize:13, color:'#64748b' }}>None found</span>}
                    </div>
                  </Card>
                </div>

                {result.clickbait_words?.length > 0 && (
                  <Card label="Clickbait words detected">
                    <div style={{ marginTop:4 }}>
                      {result.clickbait_words.map(w => <Tag key={w} word={w} color="#fbbf24" />)}
                    </div>
                  </Card>
                )}

                <Card label="News Cross-Check">
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                    <span style={{ fontSize:20 }}>{result.found_in_news ? '✅' : '❌'}</span>
                    <span style={{ fontSize:14, color: result.found_in_news ? '#4ade80' : '#f87171' }}>
                      {result.found_in_news ? 'Ye news doosre sources mein bhi mili!' : 'Doosre sources mein nahi mili'}
                    </span>
                  </div>
                  {result.news_sources?.map((s, i) => (
                    <div key={i} style={{ fontSize:13, color:'#94a3b8', padding:'4px 0',
                      borderTop: i > 0 ? '0.5px solid #334155' : 'none' }}>
                      📰 <span style={{ color:'#f1f5f9' }}>{s.name}</span>
                    </div>
                  ))}
                </Card>

                {result.fact_checks?.length > 0 && (
                  <Card label="Google Fact Check">
                    {result.fact_checks.map((fc, i) => (
                      <div key={i} style={{ padding:'8px 0', borderTop: i > 0 ? '0.5px solid #334155' : 'none' }}>
                        <div style={{ fontSize:13, color:'#cbd5e1', marginBottom:4 }}>{fc.claim}</div>
                        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                          <Tag word={fc.rating} color="#fbbf24" />
                          <span style={{ fontSize:12, color:'#64748b' }}>— {fc.publisher}</span>
                        </div>
                      </div>
                    ))}
                  </Card>
                )}

                {result.fact_checks?.length === 0 && (
                  <Card label="Google Fact Check">
                    <span style={{ fontSize:13, color:'#64748b' }}>Koi fact-check nahi mila</span>
                  </Card>
                )}

                {result.groq_verdict && (
                  <Card label="🤖 AI Fact Check (Groq)">
                    <p style={{ fontSize:14, color:'#cbd5e1', lineHeight:1.7 }}>
                      {result.groq_verdict}
                    </p>
                  </Card>
                )}

                <Card label="AI Summary">
                  <p style={{ fontSize:14, color:'#cbd5e1', lineHeight:1.7 }}>{result.summary}</p>
                </Card>

              </div>
            )}
          </div>

          {/* Chatbot */}
          {chatOpen && (
            <div style={{ width:320, background:'#1e293b', border:'0.5px solid #334155',
              borderRadius:16, display:'flex', flexDirection:'column', height:'fit-content',
              position:'sticky', top:'1rem', maxHeight:'85vh' }}>
              <div style={{ padding:'1rem', borderBottom:'0.5px solid #334155',
                display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <div>
                  <div style={{ fontSize:15, fontWeight:500 }}>💬 TruthLens AI</div>
                  <div style={{ fontSize:11, color:'#64748b' }}>Powered by Groq</div>
                </div>
                <button onClick={clearChat}
                  style={{ background:'transparent', border:'0.5px solid #334155', borderRadius:6,
                    color:'#64748b', fontSize:11, padding:'4px 8px', cursor:'pointer' }}>
                  Clear
                </button>
              </div>

              <div style={{ flex:1, overflowY:'auto', padding:'1rem', display:'flex',
                flexDirection:'column', gap:10, maxHeight:'50vh' }}>
                {chatMessages.map((msg, i) => (
                  <div key={i} style={{
                    alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    background: msg.role === 'user' ? '#3b82f6' : '#0f172a',
                    color: '#f1f5f9', borderRadius:10, padding:'8px 12px',
                    fontSize:13, maxWidth:'85%', lineHeight:1.5,
                    border: msg.role === 'bot' ? '0.5px solid #334155' : 'none'
                  }}>
                    {msg.text}
                  </div>
                ))}
                {chatLoading && (
                  <div style={{ alignSelf:'flex-start', background:'#0f172a', border:'0.5px solid #334155',
                    borderRadius:10, padding:'8px 12px', fontSize:13, color:'#64748b' }}>
                    Typing...
                  </div>
                )}
              </div>

              <div style={{ padding:'1rem', borderTop:'0.5px solid #334155', display:'flex', gap:8 }}>
                <input value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                  placeholder="Kuch bhi poochho..."
                  style={{ flex:1, background:'#0f172a', border:'0.5px solid #334155', borderRadius:8,
                    color:'#f1f5f9', fontSize:13, padding:'8px 12px', fontFamily:'inherit' }}/>
                <button onClick={sendChat} disabled={chatLoading || !chatInput.trim()}
                  style={{ background: chatLoading || !chatInput.trim() ? '#334155' : '#6366f1',
                    color: chatLoading || !chatInput.trim() ? '#64748b' : 'white',
                    border:'none', borderRadius:8, padding:'8px 14px', fontSize:14, cursor:'pointer' }}>
                  ➤
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}