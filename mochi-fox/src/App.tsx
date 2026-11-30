import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getHealthCheckQueryKey, useHealthCheck, useSendMochiFoxChat } from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Braces, Check, ChevronRight, Code2, FileCode2, FileImage, FileText, FolderOpen, Globe2, HardDrive, Image, MessageCircle, Monitor, Plus, RefreshCw, Send, Sparkles, Upload, X } from 'lucide-react';
import originalIndex from './user-site/index.html?raw';
import originalStyle from './user-site/style.css?raw';
import originalScript from './user-site/script.js?raw';
import originalServer from './user-site/server.mjs?raw';

type ProjectFile = { path: string; content: string; mediaType: string };
type ChatMessage = { role: 'user' | 'assistant'; content: string };
const STORAGE_KEY = 'mochi-fox-workspace-v2';
const ORIGINAL_FILES: ProjectFile[] = [
  { path: 'index.html', content: originalIndex, mediaType: 'text/html' },
  { path: 'style.css', content: originalStyle, mediaType: 'text/css' },
  { path: 'script.js', content: originalScript, mediaType: 'text/javascript' },
  { path: 'server.mjs', content: originalServer, mediaType: 'text/javascript' },
];
const queryClient = new QueryClient();
const PREVIEW_CHAT_BRIDGE = `(() => {
  let nextRequestId = 0;
  const pending = new Map();
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.data?.type !== 'mochi-fox-chat-response') return;
    const resolve = pending.get(event.data.id);
    if (!resolve) return;
    pending.delete(event.data.id);
    resolve(event.data);
  });
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    let pathname;
    try { pathname = new URL(url, window.location.href).pathname; }
    catch { return nativeFetch(input, init); }
    if (pathname !== '/api/chat') return nativeFetch(input, init);
    const body = typeof init.body === 'string' ? init.body : input instanceof Request ? await input.clone().text() : '';
    const id = ++nextRequestId;
    const response = await new Promise((resolve) => {
      const timeout = window.setTimeout(() => {
        pending.delete(id);
        resolve({ status: 502, payload: { error: 'The chat request timed out.' } });
      }, 60000);
      pending.set(id, (value) => { window.clearTimeout(timeout); resolve(value); });
      window.parent.postMessage({ type: 'mochi-fox-chat-request', id, body }, '*');
    });
    return new Response(JSON.stringify(response.payload), {
      status: response.status,
      headers: { 'content-type': 'application/json' },
    });
  };
})();`;

function loadProjectFiles(): ProjectFile[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed as ProjectFile[];
    }
  } catch { /* Start from the committed source files if saved browser data is unreadable. */ }
  return ORIGINAL_FILES;
}

function fileIcon(file: ProjectFile) {
  if (file.mediaType.startsWith('image/')) return <FileImage size={14} />;
  if (/\.html?$/i.test(file.path)) return <Globe2 size={14} />;
  if (/\.css$/i.test(file.path)) return <Braces size={14} />;
  if (/\.(js|ts|jsx|tsx)$/i.test(file.path)) return <FileCode2 size={14} />;
  return <FileText size={14} />;
}

function humanSize(value: string) {
  const bytes = new Blob([value]).size;
  return bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function makePreview(files: ProjectFile[]) {
  const htmlFile = files.find((file) => /\.html?$/i.test(file.path));
  if (!htmlFile) return '';
  let html = htmlFile.content;
  const byPath = new Map(files.map((file) => [file.path.replace(/\\/g, '/'), file]));
  const resolve = (value: string, sourcePath = htmlFile.path) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) return undefined;
    let decoded = value.split(/[?#]/)[0];
    try { decoded = decodeURIComponent(decoded); } catch { /* Keep malformed paths unchanged. */ }
    const isRootRelative = decoded.startsWith('/');
    const segments = isRootRelative
      ? []
      : sourcePath.replace(/\\/g, '/').split('/').slice(0, -1);
    for (const segment of decoded.replace(/\\/g, '/').split('/')) {
      if (!segment || segment === '.') continue;
      if (segment === '..') segments.pop();
      else segments.push(segment);
    }
    const clean = segments.join('/');
    const exact = byPath.get(clean);
    if (exact) return exact;
    const sameName = files.filter((file) => file.path.split('/').pop() === clean.split('/').pop());
    return sameName.length === 1 ? sameName[0] : undefined;
  };
  const assetUrl = (file: ProjectFile) => {
    const content = file.content.trim();
    if (/^data:/i.test(content)) return content;
    if (file.mediaType === 'image/svg+xml' || /\.svg$/i.test(file.path)) {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(file.content)}`;
    }
    return undefined;
  };
  const rewriteCss = (css: string, sourcePath: string) => css.replace(
    /url\(\s*(?:(["'])(.*?)\1|([^)]*?))\s*\)/gi,
    (reference, _quote, quoted, unquoted) => {
      const value = String(quoted ?? unquoted ?? '').trim();
      const file = resolve(value, sourcePath);
      const url = file && assetUrl(file);
      return url ? `url("${url}")` : reference;
    },
  );
  html = html.replace(/<link\b([^>]*?)href=(["'])([^"']+\.css(?:[?#][^"']*)?)\2([^>]*)>/gi, (tag, before, quote, href, after) => {
    const file = resolve(href, htmlFile.path);
    return file ? `<style>${rewriteCss(file.content, file.path).replace(/<\/style/gi, '<\\/style')}</style>` : tag;
  });
  html = html.replace(/<script\b([^>]*?)src=(["'])([^"']+\.js(?:[?#][^"']*)?)\2([^>]*)>\s*<\/script>/gi, (tag, before, quote, src, after) => {
    const file = resolve(src, htmlFile.path);
    const attributes = `${before}${after}`;
    return file ? `<script${attributes}>${file.content.replace(/<\/script/gi, '<\\/script')}<\/script>` : tag;
  });
  html = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (_tag, attributes, css) =>
    `<style${attributes}>${rewriteCss(css, htmlFile.path).replace(/<\/style/gi, '<\\/style')}</style>`,
  );
  html = html.replace(/\b(src|href)=(["'])(?!data:|https?:|#|mailto:|\/\/)([^"']+)\2/gi, (attribute, key, quote, value) => {
    const file = resolve(value, htmlFile.path);
    const url = file && assetUrl(file);
    return url ? `${key}=${quote}${url}${quote}` : attribute;
  });
  const styles = files.filter((file) => /\.css$/i.test(file.path) && !htmlFile.content.includes(file.path.split('/').pop() || '\u0000'));
  if (styles.length) html = html.replace(/<\/head\s*>/i, `<style>${styles.map((file) => rewriteCss(file.content, file.path)).join('\n').replace(/<\/style/gi, '<\\/style')}</style></head>`);
  const scripts = files.filter((file) => /\.js$/i.test(file.path) && !htmlFile.content.includes(file.path.split('/').pop() || '\u0000'));
  if (scripts.length) html = html.replace(/<\/body\s*>/i, `${scripts.map((file) => `<script>${file.content.replace(/<\/script/gi, '<\\/script')}<\/script>`).join('\n')}</body>`);
  const bridge = `<script>${PREVIEW_CHAT_BRIDGE}</script>`;
  if (/<head\b[^>]*>/i.test(html)) html = html.replace(/<head\b[^>]*>/i, (head) => `${head}${bridge}`);
  else html = `${bridge}${html}`;
  return html;
}

function Home() {
  const [initialFiles] = useState<ProjectFile[]>(loadProjectFiles);
  const [files, setFiles] = useState<ProjectFile[]>(initialFiles);
  const [selectedPath, setSelectedPath] = useState(() => initialFiles.find((file) => /\.html?$/i.test(file.path))?.path || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [view, setView] = useState<'preview' | 'chat'>('preview');
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState('');
  const [previewKey, setPreviewKey] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);
  const previewFrame = useRef<HTMLIFrameElement>(null);
  const chatEnd = useRef<HTMLDivElement>(null);
  const health = useHealthCheck({ query: { queryKey: getHealthCheckQueryKey(), refetchInterval: 30000 } });
  const sendChat = useSendMochiFoxChat();
  const activeFile = files.find((file) => file.path === selectedPath);
  const textFile = activeFile && !activeFile.mediaType.startsWith('image/');
  const preview = useMemo(() => makePreview(files), [files]);
  const htmlFiles = files.filter((file) => /\.html?$/i.test(file.path));

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(files)); } catch { setToast('Storage is full. Large images may not persist after reload.'); }
  }, [files]);
  useEffect(() => { if (!toast) return undefined; const timer = window.setTimeout(() => setToast(''), 2800); return () => window.clearTimeout(timer); }, [toast]);
  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, sendChat.isPending]);
  useEffect(() => {
    const handlePreviewChat = async (event: MessageEvent) => {
      const frame = previewFrame.current;
      if (!frame?.contentWindow || event.source !== frame.contentWindow) return;
      const request = event.data as { type?: unknown; id?: unknown; body?: unknown } | null;
      if (!request || request.type !== 'mochi-fox-chat-request' || typeof request.id !== 'number' || !Number.isSafeInteger(request.id) || typeof request.body !== 'string' || request.body.length > 80_000) return;
      const requestId = request.id;
      const requestBody = request.body;
      let status = 502;
      let payload: unknown = { error: 'Could not reach the chat service. Try again.' };
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
        });
        status = response.status;
        payload = await response.json();
      } catch { /* Return the safe default message to the isolated preview. */ }
      frame.contentWindow?.postMessage({ type: 'mochi-fox-chat-response', id: requestId, status, payload }, '*');
    };
    window.addEventListener('message', handlePreviewChat);
    return () => window.removeEventListener('message', handlePreviewChat);
  }, []);

  const importFiles = useCallback(async (picked: FileList | File[]) => {
    const incoming = Array.from(picked);
    if (!incoming.length) return;
    const additions = await Promise.all(incoming.map(async (file) => {
      const path = ((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name).replace(/^\/+/, '');
      const mediaType = file.type || (/\.(html?)$/i.test(path) ? 'text/html' : /\.css$/i.test(path) ? 'text/css' : /\.(js|mjs)$/i.test(path) ? 'text/javascript' : 'application/octet-stream');
      const content = mediaType.startsWith('image/') || !mediaType.startsWith('text/') && !/\.(html?|css|js|mjs|ts|tsx|jsx|json|md|svg|xml|txt)$/i.test(path)
        ? await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error(`Could not read ${path}`)); reader.readAsDataURL(file); })
        : await file.text();
      return { path, mediaType: mediaType === 'application/octet-stream' && /\.svg$/i.test(path) ? 'image/svg+xml' : mediaType, content };
    }));
    setFiles((current) => {
      const merged = new Map(current.map((file) => [file.path, file]));
      additions.forEach((file) => merged.set(file.path, file));
      return Array.from(merged.values()).sort((a, b) => a.path.localeCompare(b.path));
    });
    setSelectedPath((selected) => selected || additions.find((file) => /\.html?$/i.test(file.path))?.path || additions.find((file) => !file.mediaType.startsWith('image/'))?.path || '');
    setToast(`${additions.length} file${additions.length === 1 ? '' : 's'} added to your workspace`);
  }, []);

  const onInput = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) void importFiles(event.target.files);
    event.target.value = '';
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault(); setDragging(false);
    const dropped = Array.from(event.dataTransfer.files);
    void importFiles(dropped);
  };
  const updateFile = (content: string) => {
    if (!activeFile) return;
    setFiles((current) => current.map((file) => file.path === activeFile.path ? { ...file, content } : file));
  };
  const removeFile = (path: string) => {
    setFiles((current) => current.filter((file) => file.path !== path));
    if (selectedPath === path) setSelectedPath('');
    setToast('File removed from this workspace');
  };
  const projectContext = useMemo(() => {
    if (!files.length) return undefined;
    const contextFiles = files.filter((file) => !file.mediaType.startsWith('image/'));
    const chunks = contextFiles.map((file) => `--- ${file.path} ---\n${file.content.slice(0, 6500)}`);
    return chunks.join('\n\n').slice(0, 15000);
  }, [files]);

  const submitChat = (event?: FormEvent) => {
    event?.preventDefault();
    const content = draft.trim();
    if (!content || sendChat.isPending) return;
    const updated: ChatMessage[] = [...messages, { role: 'user', content }];
    setMessages(updated);
    setDraft('');
    sendChat.mutate({ data: { messages: updated.slice(-20), projectContext } }, {
      onSuccess: (reply) => setMessages((current) => [...current, { role: 'assistant', content: reply.content }]),
      onError: () => undefined,
    });
  };
  const retryChat = () => {
    sendChat.reset();
    const conversation = messages.slice(-20);
    if (conversation.length) sendChat.mutate({ data: { messages: conversation, projectContext } }, {
      onSuccess: (reply) => setMessages((current) => [...current, { role: 'assistant', content: reply.content }]),
    });
  };
  const errorText = sendChat.error ? String((sendChat.error as Error).message || sendChat.error) : '';
  const missingKey = /api.key|openai.*key|not configured|missing.*key/i.test(errorText);

  return (
    <main className="workbench" data-testid="mochi-fox-workspace">
      <header className="topbar">
        <div className="brand" aria-label="Mochi Fox">
          <div className="fox-mark" aria-hidden="true"><Sparkles size={19} strokeWidth={2.4} /></div>
          <div><div className="brand-name">mochi fox</div><div className="brand-sub">your site, your way</div></div>
        </div>
        <div className="top-project"><FolderOpen size={14} /><span>Workspace</span><ChevronRight size={12} /><strong>{files.length ? 'Imported site' : 'No site yet'}</strong></div>
        <div className="top-spacer" />
        <div className="health-pill" data-testid="status-server">
          <span className={`health-dot ${health.isError ? 'down' : ''}`} />
          {health.isLoading ? 'Checking server' : health.isError ? 'Server unavailable' : 'Workbench ready'}
        </div>
        <button className="top-action" type="button" onClick={() => fileInput.current?.click()} data-testid="button-import-files" aria-label="Import site files"><Upload size={14} /> Import files</button>
      </header>
      <section className="workspace">
        <aside className="file-sidebar" aria-label="Project files">
          <div className="sidebar-head"><span className="eyebrow">Your files <span>· {files.length}</span></span><div style={{ display: 'flex', gap: 5 }}>
            <button className="tiny-icon" type="button" onClick={() => folderInput.current?.click()} aria-label="Import a folder" title="Import a folder" data-testid="button-import-folder"><FolderOpen size={14} /></button>
            <button className="tiny-icon" type="button" onClick={() => fileInput.current?.click()} aria-label="Add files" title="Add files" data-testid="button-add-files"><Plus size={15} /></button>
          </div></div>
          <div
            className={`import-drop ${dragging ? 'dragging' : ''}`}
            role="button" tabIndex={0} aria-label="Import files or a folder"
            data-testid="drop-import-files"
            onClick={() => fileInput.current?.click()}
            onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') fileInput.current?.click(); }}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)} onDrop={onDrop}
          >
            <div className="import-icon"><Upload size={16} /></div>
            <div><div className="import-title">{dragging ? 'Drop files to add them' : 'Bring your site in'}</div><div className="import-copy">Drop files here, or <u>browse files</u><br />Keep your folders with folder import</div></div>
          </div>
          <input ref={fileInput} type="file" multiple className="sr-only" aria-label="Choose website files" data-testid="input-import-files" onChange={onInput} />
          <input ref={folderInput} type="file" multiple className="sr-only" aria-label="Choose website folder" data-testid="input-import-folder" onChange={onInput} {...({ webkitdirectory: '', directory: '' } as Record<string, string>)} />
          <div className="file-list" role="list" aria-label="Imported files">
            {!files.length ? <div className="file-empty" data-testid="empty-file-list">Your original files stay yours.<br />Import HTML, styles, scripts, and assets to start.</div> : files.map((file) => (
              <div key={file.path} className={`file-row ${selectedPath === file.path ? 'active' : ''}`} role="listitem" data-testid={`file-row-${file.path.replace(/[^a-zA-Z0-9]+/g, '-')}`}>
                <button className="file-row" style={{ padding: 0, minWidth: 0 }} type="button" onClick={() => setSelectedPath(file.path)} aria-label={`Open ${file.path}`} data-testid={`button-open-${file.path.replace(/[^a-zA-Z0-9]+/g, '-')}`}>
                  {fileIcon(file)}<span className="file-name">{file.path}</span><span className="file-size">{humanSize(file.content)}</span>
                </button>
                <button type="button" className="tiny-icon" style={{ width: 23, height: 23, border: 0, background: 'transparent' }} onClick={() => removeFile(file.path)} aria-label={`Remove ${file.path}`} data-testid={`button-remove-${file.path.replace(/[^a-zA-Z0-9]+/g, '-')}`}><X size={12} /></button>
              </div>
            ))}
          </div>
          <div className="sidebar-foot"><HardDrive size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />Original files are in the project. Editor changes save in this browser.</div>
        </aside>
        <section className="editor-pane" aria-label="Source editor">
          <div className="pane-toolbar">
            {activeFile ? <div className="tab-file">{fileIcon(activeFile)}<span>{activeFile.path}</span>{activeFile.mediaType.startsWith('image/') ? null : <span className="dirty-dot" title="Changes save automatically" />}</div> : <span className="tool-note">Editor</span>}
            <div className="toolbar-spacer" />
            {activeFile && !activeFile.mediaType.startsWith('image/') && <span className="tool-note">Local autosave</span>}
            {activeFile && activeFile.mediaType.startsWith('image/') && <button type="button" className="tiny-icon" aria-label="Remove selected image" data-testid="button-remove-selected-image" onClick={() => removeFile(activeFile.path)}><X size={13} /></button>}
          </div>
          {textFile ? <div className="editor-wrap">
            <div className="line-numbers" aria-hidden="true">{Array.from({ length: Math.max(1, activeFile.content.split('\n').length) }, (_, index) => index + 1).join('\n')}</div>
            <textarea
              className="code-editor" spellCheck={false} aria-label={`Edit ${activeFile.path}`} data-testid="input-source-editor"
              value={activeFile.content} onChange={(event) => updateFile(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Tab') { event.preventDefault(); const target = event.currentTarget; const start = target.selectionStart; const end = target.selectionEnd; updateFile(`${activeFile.content.slice(0, start)}  ${activeFile.content.slice(end)}`); requestAnimationFrame(() => { target.selectionStart = target.selectionEnd = start + 2; }); }
              }}
            />
          </div> : activeFile ? <div className="empty-editor"><div className="empty-editor-card"><div className="empty-spark"><Image size={22} /></div><h2>Asset imported</h2><p>This file is kept with your project and available to your site preview. Source editing is for text files.</p></div></div> : <div className="empty-editor"><div className="empty-editor-card"><div className="empty-spark"><Code2 size={22} /></div><h2>Your source, untouched</h2><p>Choose an imported file to inspect it. Nothing changes until you type here.</p></div></div>}
        </section>
        <section className="right-pane" aria-label="Site preview and assistant">
          <div className="right-tabs" role="tablist" aria-label="Workbench panels">
            <button className={`right-tab ${view === 'preview' ? 'active' : ''}`} type="button" role="tab" aria-selected={view === 'preview'} onClick={() => setView('preview')} data-testid="tab-preview"><Monitor size={13} /> Live preview</button>
            <button className={`right-tab ${view === 'chat' ? 'active' : ''}`} type="button" role="tab" aria-selected={view === 'chat'} onClick={() => setView('chat')} data-testid="tab-chat"><MessageCircle size={13} /> Mochi helper</button>
          </div>
          <div className="right-pane-body">
            {view === 'preview' ? <>
              <div className="preview-top"><div className="browser-dots"><i /><i /><i /></div><div className="preview-url">{htmlFiles[0]?.path || 'Your imported website will appear here'}</div><button type="button" className="preview-refresh" aria-label="Refresh preview" data-testid="button-refresh-preview" onClick={() => setPreviewKey((key) => key + 1)}><RefreshCw size={13} /></button></div>
              <div className="preview-frame-wrap" data-testid="site-preview">
                {preview ? <iframe ref={previewFrame} key={previewKey} className="site-frame" title="Preview of your imported website" sandbox="allow-scripts allow-forms allow-modals" srcDoc={preview} /> : <div className="preview-empty"><div className="preview-empty-inner"><div className="preview-empty-icon"><Globe2 size={20} /></div><strong>Your site, right here</strong><span>Import an HTML file to preview your actual website. We never fill this space with a made-up sample.</span></div></div>}
              </div>
              <div className="preview-caption"><Check size={11} style={{ verticalAlign: 'middle', marginRight: 4, color: '#8cae88' }} />Isolated preview · changes refresh as you edit</div>
            </> : <>
              <div className="chat-panel">
                <div className="chat-header"><div className="chat-badge"><Sparkles size={15} /></div><div><div className="chat-title">Mochi helper</div><div className="chat-subtitle">Thoughtful help for your actual code</div></div></div>
                <div className="chat-divider" />
                <div className="chat-thread" role="log" aria-live="polite" data-testid="chat-message-list">
                  {!messages.length && <div className="welcome-note" data-testid="chat-welcome"><strong>A careful pair of hands.</strong>Ask about your files, or request one small change at a time. Mochi sees your imported source as context and won’t invent a replacement site.
                    {files.length > 0 && <div className="suggestion-row">
                      <button type="button" className="suggestion" onClick={() => setDraft('Can you explain how this page is put together?')} data-testid="suggestion-explain">Explain this page</button>
                      <button type="button" className="suggestion" onClick={() => setDraft('Help me make a small, targeted improvement to the current site.')} data-testid="suggestion-improve">Suggest a small improvement</button>
                    </div>}
                  </div>}
                  {messages.map((message, index) => <div className={`message ${message.role}`} key={`${index}-${message.role}`} data-testid={`chat-message-${message.role}-${index}`}><span className="message-meta">{message.role === 'user' ? 'You' : 'Mochi'}</span>{message.content}</div>)}
                  {sendChat.isPending && <div className="chat-loading" role="status" data-testid="status-chat-loading">Mochi is reading the project…</div>}
                  <div ref={chatEnd} />
                </div>
                {sendChat.isError && <div className="chat-error" role="alert" data-testid="error-chat">
                  {missingKey ? 'Mochi needs an OpenAI API key before it can reply. Add the key on the server, then try again.' : `Mochi couldn’t send that message${errorText ? `: ${errorText}` : '.'}`}
                  <button type="button" onClick={retryChat} data-testid="button-chat-retry">Try again</button>
                </div>}
                <form className="chat-compose" onSubmit={submitChat}>
                  <div className="compose-box"><label htmlFor="mochi-chat-input" className="sr-only">Ask Mochi about your project</label><textarea id="mochi-chat-input" className="chat-input" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={files.length ? 'Ask about your code or a specific change…' : 'Ask a question (import files to add project context)…'} aria-label="Message Mochi" data-testid="input-chat-message" onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submitChat(); } }} />
                    <div className="compose-bottom"><span className="context-label"><Code2 size={11} />{files.length ? `${files.filter((file) => !file.mediaType.startsWith('image/')).length} source files in context` : 'No files imported yet'}</span><button type="submit" className="send-button" disabled={!draft.trim() || sendChat.isPending} data-testid="button-send-chat" aria-label="Send message to Mochi"><Send size={12} /> Send</button></div>
                  </div><div className="chat-footnote">Replies are suggestions; your files only change when you edit them.</div>
                </form>
              </div>
            </>}
          </div>
        </section>
      </section>
      {toast && <div className="toast-message" role="status" data-testid="status-workspace-toast">{toast}</div>}
    </main>
  );
}

function Router() {
  return <RoutedErrorBoundary><Switch><Route path="/" component={Home} /><Route component={NotFound} /></Switch></RoutedErrorBoundary>;
}
function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}
function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router /></WouterRouter><Toaster /></TooltipProvider></QueryClientProvider>;
}
export default App;
