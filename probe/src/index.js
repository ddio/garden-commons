// 可行性測試：從 Cloudflare Worker 不登入抓一則花園新城舊社團的貼文，看拿得到什麼。
// 只接受貼文編號，網址固定是這個社團，避免變成任意網址的代理。
const GROUP = '725802724167214'
const meta = (html, key) => {
  const m = html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`))
  return m ? m[1].replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, '&').replace(/&quot;/g, '"') : null
}
export default {
  async fetch(request) {
    const url = new URL(request.url)
    const id = url.searchParams.get('id') || ''
    if (!/^\d{5,20}$/.test(id)) return new Response('id?', { status: 400 })
    const ua = url.searchParams.get('ua')
    const headers = ua === 'named' ? { 'User-Agent': 'garden-commons-link-preview/0.1' } : ua === 'curl' ? { 'User-Agent': 'curl/8.5.0', Accept: '*/*' } : {}
    const res = await fetch(`https://www.facebook.com/groups/${GROUP}/posts/${id}/`, { headers, redirect: 'follow' })
    const html = await res.text()
    const desc = meta(html, 'og:description')
    return Response.json({
      colo: request.cf && request.cf.colo, ua: ua || 'default', status: res.status, finalUrl: res.url, bytes: html.length,
      title: meta(html, 'og:title'), descChars: desc ? desc.length : 0, descStart: desc ? desc.slice(0, 60) : null,
      hasImage: !!meta(html, 'og:image'), loginWall: /login_form|\/login\/\?next|id="login/.test(html),
      htmlTitle: (html.match(/<title[^>]*>([^<]*)/) || [])[1] || null,
    })
  },
}
