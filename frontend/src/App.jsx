import { useEffect, useMemo, useState } from 'react'
import { Bot, Braces, Bug, Check, ChevronDown, Code2, Copy, Cpu, FileCode2, Github, History, Lightbulb, Loader2, MessageSquareText, Moon, Play, RotateCcw, ShieldCheck, Sparkles, WandSparkles, Zap } from 'lucide-react'

const examples = {
  python: `def find_average(numbers):
    total = 0
    for number in numbers:
        total += number
    return total / len(numbers)

scores = [85, 90, 78]
print(find_average(scores))`,
  java: `public class Main {
    public static int findMax(int[] values) {
        int max = values[0];
        for (int value : values) {
            if (value > max) max = value;
        }
        return max;
    }
}`,
  javascript: `function getUserName(user) {
  return user.profile.name.toUpperCase();
}

const user = { profile: { name: "Alex" } };
console.log(getUserName(user));`
}

const modes = [
  { id: 'explain', title: 'Explain code', desc: 'Understand any code snippet', icon: MessageSquareText },
  { id: 'review', title: 'Code review', desc: 'Quality, readability & best practices', icon: ShieldCheck },
  { id: 'debug', title: 'Find bugs', desc: 'Spot issues and edge cases', icon: Bug },
  { id: 'improve', title: 'Improve code', desc: 'Refactor and optimize', icon: WandSparkles },
]

export default function App() {
  const [language, setLanguage] = useState('python')
  const [mode, setMode] = useState('review')
  const [code, setCode] = useState(examples.python)
  const [result, setResult] = useState('')
  const [provider, setProvider] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [health, setHealth] = useState('checking')
  const [history, setHistory] = useState([])
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetch('/api/health').then(r => r.json()).then(data => setHealth(data.status === 'ok' ? 'online' : 'degraded')).catch(() => setHealth('offline'))
  }, [])

  const selectedMode = useMemo(() => modes.find(item => item.id === mode), [mode])

  async function analyze() {
    if (!code.trim()) { setError('Paste some code before starting an analysis.'); return }
    setLoading(true); setError(''); setResult('')
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, mode })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || data.detail || 'Analysis failed. Check that the backend and AI service are running.')
      setResult(data.result); setProvider(data.provider || 'unknown')
      setHistory(prev => [{ id: Date.now(), mode, language, code, result: data.result }, ...prev].slice(0, 8))
    } catch (e) { setError(e.message || 'Something went wrong.') }
    finally { setLoading(false) }
  }

  async function copyResult() {
    try { await navigator.clipboard.writeText(result); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { setError('Clipboard access was blocked by your browser.') }
  }

  function loadExample() { setCode(examples[language] || examples.python); setResult(''); setError('') }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Bot size={22}/></div><span>devpilot<span className="brand-ai">.ai</span></span></div>
      <div className="side-label">WORKSPACE</div>
      <button className="nav-item active"><Code2 size={17}/> Code assistant</button>
      <button className="nav-item" onClick={() => setResult(history.length ? history[0].result : "No analyses yet. Run your first code analysis to see it here.")}><History size={17}/> Recent analyses <span className="nav-count">{history.length}</span></button>
      <div className="side-label tools-label">YOUR TOOLKIT</div>
      {modes.map(item => <button key={item.id} className={`tool-link ${mode === item.id ? 'chosen' : ''}`} onClick={() => setMode(item.id)}><item.icon size={16}/>{item.title}</button>)}
      <div className="sidebar-bottom">
        <div className="pro-card"><div className="pro-icon"><Sparkles size={16}/></div><strong>Build with confidence</strong><p>Your AI pair programmer for cleaner, smarter code.</p></div>
        <a className="github-link" href="https://github.com" target="_blank" rel="noreferrer"><Github size={16}/> GitHub <span>↗</span></a>
        <div className="profile"><div className="avatar">DP</div><div><strong>Developer</strong><small>Free workspace</small></div><ChevronDown size={15}/></div>
      </div>
    </aside>

    <main className="main">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>Code assistant</b></div><div className="top-actions"><div className={`status ${health}`}><i/>{health === 'checking' ? 'Connecting' : health === 'online' ? 'Systems online' : health === 'degraded' ? 'AI service degraded' : 'Backend offline'}</div><button className="icon-btn" title="Theme"><Moon size={17}/></button></div></header>
      <section className="hero"><div className="eyebrow"><span className="eyebrow-dot"/> YOUR AI-POWERED DEVELOPMENT PARTNER</div><h1>Code smarter.<br/><span>Ship with confidence.</span></h1><p>Understand complex code, catch bugs early, and level up your development workflow — all in one place.</p></section>

      <section className="mode-grid">
        {modes.map(item => <button key={item.id} className={`mode-card ${mode === item.id ? 'selected' : ''}`} onClick={() => setMode(item.id)}>
          <div className="mode-icon"><item.icon size={19}/></div><div className="mode-copy"><strong>{item.title}</strong><small>{item.desc}</small></div>{mode === item.id && <span className="selected-dot"><Check size={12}/></span>}
        </button>)}
      </section>

      <section className="workspace">
        <div className="panel editor-panel">
          <div className="panel-head"><div className="panel-title"><div className="panel-symbol"><FileCode2 size={16}/></div><strong>Code editor</strong><span className="subtle-tag">INPUT</span></div><div className="editor-actions"><select value={language} onChange={e => {setLanguage(e.target.value); setCode(examples[e.target.value] || '')}} aria-label="Programming language"><option value="python">Python</option><option value="java">Java</option><option value="javascript">JavaScript</option><option value="cpp">C++</option><option value="sql">SQL</option><option value="auto">Auto detect</option></select><button className="text-btn" onClick={loadExample}><RotateCcw size={13}/> Example</button></div></div>
          <div className="editor-meta"><span><span className="live-dot"/> {language === 'auto' ? 'Auto detect' : language}</span><span>{code.length.toLocaleString()} characters</span></div>
          <textarea className="code-input" spellCheck="false" value={code} onChange={e => setCode(e.target.value)} placeholder="Paste your code here..." aria-label="Code input"/>
          <div className="editor-footer"><span><Braces size={14}/> Supports multiple languages</span><button className="run-btn" onClick={analyze} disabled={loading || !code.trim()}>{loading ? <><Loader2 className="spin" size={16}/> Analyzing...</> : <><Play size={15} fill="currentColor"/> Run {selectedMode.title}</>}</button></div>
        </div>

        <div className="panel output-panel">
          <div className="panel-head"><div className="panel-title"><div className="panel-symbol output-symbol"><Sparkles size={16}/></div><strong>DevPilot insights</strong><span className="subtle-tag">OUTPUT</span></div>{result && <button className="copy-btn" onClick={copyResult}>{copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? 'Copied' : 'Copy'}</button>}</div>
          {!result && !loading && <div className="empty-state"><div className="empty-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="empty-core"><Bot size={34}/></div><span className="spark spark-a">✦</span><span className="spark spark-b">✧</span></div><h3>Your insights start here</h3><p>Choose an analysis mode, add your code, and let DevPilot do the heavy lifting.</p><div className="tip"><Lightbulb size={15}/><span><b>Pro tip</b> — Try the example snippet to see how it works.</span></div></div>}
          {loading && <div className="loading-state"><div className="loader-orb"><Cpu size={27}/></div><strong>Analyzing your code</strong><span>Looking for patterns, issues, and opportunities...</span></div>}
          {error && <div className="error-box">{error}</div>}
          {result && <div className="result-wrap"><div className="result-meta"><span className="result-mode">{selectedMode.title}</span><span className={`provider ${provider}`}>{provider === 'llm' ? '✦ AI-powered' : '◈ Local analysis'}</span></div><pre className="result-text">{result}</pre><div className="result-foot"><Zap size={13}/> {provider === 'llm' ? 'Generated by your configured LLM provider' : 'Heuristic fallback · Configure an LLM key for deeper analysis'}</div></div>}
        </div>
      </section>
      <footer className="footer"><span>DEVpilot AI <b>•</b> Made for developers</span><span>Think clearly. Code confidently. <Sparkles size={12}/></span></footer>
    </main>
  </div>
}

