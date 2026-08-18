/**
 * BarnumPT bridge - everything the skill needs to do inside a ClickFunnels tab.
 *
 * Load it into a tab on <subdomain>.myclickfunnels.com:
 *   (0,eval)(await fetch('https://cdn.jsdelivr.net/...').then(r => r.text()))
 * or paste the file contents. Then drive it through window.CF.
 *
 *   await CF.ctx()                     // subdomain, site id, csrf, where we are
 *   await CF.createFunnel('My Funnel') // -> funnelId
 *   await CF.addPage('Opt In')         // run on the workflow page -> { pageId }
 *   await CF.build(markup)             // FunnelWind markup -> PageTree
 *   await CF.push()                    // write the PageTree into the open page
 *   CF.previewUrl()                    // where to look at the result
 *
 * Every call returns plain JSON so the transcript stays readable.
 */
;(() => {
  const CDN = 'https://cdn.jsdelivr.net/npm'
  const ELEMENTS = `${CDN}/cf-elements@1.1.0/cf-elements.js`
  const PARSER = `${CDN}/cf-pagetree-parser@1.1.0/dist/cf-pagetree-parser.js`
  const FRAME_ID = 'barnumpt-render-frame'

  const wait = ms => new Promise(r => setTimeout(r, ms))

  /** Poll until the selector shows up, so we never race the React app */
  const waitFor = async (selector, timeout = 30000, root = document) => {
    const started = Date.now()
    while (Date.now() - started < timeout) {
      const el = root.querySelector(selector)
      if (el) return el
      await wait(300)
    }
    throw new Error(`timed out waiting for ${selector}`)
  }

  /** React controlled inputs ignore a plain value assignment */
  const setInput = (el, value) => {
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    ).set
    setter.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }

  let assets = null
  const loadAssets = async () => {
    if (assets) return assets
    const [elements, parser] = await Promise.all(
      [ELEMENTS, PARSER].map(u =>
        fetch(u).then(r => {
          if (!r.ok) throw new Error(`${u}: ${r.status}`)
          return r.text()
        }),
      ),
    )
    assets = { elements, parser }
    return assets
  }

  const CF = {
    pageTree: null,
    lastMarkup: null,

    // ---------------------------------------------------------------- context

    async ctx() {
      const subdomain = location.hostname.split('.')[0]
      const csrf = document
        .querySelector('meta[name="csrf-token"]')
        ?.getAttribute('content')

      // site id shows up in the workspace nav links, e.g. /account/sites/<id>/courses
      let siteId = location.pathname.match(/\/account\/sites\/([^/]+)/)?.[1] || null
      if (!siteId) {
        siteId =
          [...document.querySelectorAll('a[href*="/account/sites/"]')]
            .map(a => a.getAttribute('href').match(/\/account\/sites\/([^/]+)/)?.[1])
            .find(Boolean) || null
      }

      const funnelId = location.pathname.match(/\/account\/funnels\/([^/]+)/)?.[1] || null
      const editorIframe = document.querySelector('#react-editor-iframe')
      const editorSrc = editorIframe?.getAttribute('src') || ''
      const pageId =
        editorSrc.match(/\/account\/editor\/pages\/([^/?]+)/)?.[1] ||
        editorSrc.match(/\/account\/pages\/([^/?]+)\/editor/)?.[1] ||
        (location.pathname.includes('/edit_page/') ? location.pathname.split('/').pop() : null)

      return {
        subdomain,
        siteId,
        funnelId,
        pageId,
        hasCsrf: !!csrf,
        loggedIn: !!csrf,
        editorOpen: !!editorIframe,
        // blog posts and lessons store a template tree rather than a page tree
        isTemplateEditor: /\/account\/(blogs|courses)\//.test(location.pathname),
        url: location.href,
      }
    },

    /** Sites available in this workspace, for picking where a funnel goes */
    async listSites() {
      const res = await fetch('/account', { credentials: 'include' })
      const html = await res.text()
      const ids = [...new Set([...html.matchAll(/\/account\/sites\/([a-zA-Z0-9]+)/g)].map(m => m[1]))]
      return ids
    },

    // ------------------------------------------------------------- structure

    /**
     * Create a funnel. ClickFunnels has no JSON endpoint for this, so post the
     * same form the UI posts and read the funnel id out of the redirect.
     */
    async createFunnel(name, siteIdOverride) {
      const { subdomain, siteId: found } = await this.ctx()
      const siteId = siteIdOverride || found
      if (!siteId) throw new Error('no site id - open the workspace dashboard first')

      const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
      if (!csrf) throw new Error('no csrf token - are you logged in?')

      const frameName = 'barnumpt_funnel_create'
      document.getElementsByName(frameName)[0]?.remove()

      const iframe = document.createElement('iframe')
      iframe.name = frameName
      iframe.style.display = 'none'
      document.body.appendChild(iframe)

      const form = document.createElement('form')
      form.action = `https://${subdomain}.myclickfunnels.com/account/sites/${siteId}/funnels`
      form.method = 'POST'
      form.target = frameName
      form.style.display = 'none'
      ;[
        ['authenticity_token', csrf],
        ['funnel[name]', name],
      ].forEach(([n, v]) => {
        const input = document.createElement('input')
        input.type = 'hidden'
        input.name = n
        input.value = v
        form.appendChild(input)
      })
      document.body.appendChild(form)
      form.submit()

      const funnelId = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('timed out creating funnel')), 30000)
        iframe.onload = () => {
          clearTimeout(timer)
          try {
            const parts = iframe.contentWindow.location.href.split('/')
            const i = parts.indexOf('funnels')
            if (i !== -1 && parts[i + 1]) resolve(parts[i + 1])
            else reject(new Error('no funnel id in the redirect url'))
          } catch (e) {
            reject(new Error('could not read the redirect url: ' + e.message))
          }
        }
      })

      iframe.remove()
      form.remove()
      return {
        funnelId,
        workflowUrl: `https://${subdomain}.myclickfunnels.com/account/funnels/${funnelId}/edit_funnel_workflow`,
      }
    },

    /**
     * Add a page step to the open funnel workflow and open its editor.
     * Run this ON the workflow page (/account/funnels/<id>/edit_funnel_workflow).
     * Drives the same controls a person would click, by test id.
     */
    async addPage(name) {
      if (!location.pathname.includes('edit_funnel_workflow')) {
        throw new Error('run addPage on the funnel workflow page')
      }
      // the canvas mounts after load, and a half loaded document times out below
      while (document.readyState !== 'complete') await wait(250)
      await wait(1000)

      await waitFor('[data-testid="DefaultFlowEdgeAddButton"]')
      const addButtons = document.querySelectorAll('[data-testid="DefaultFlowEdgeAddButton"]')
      addButtons[addButtons.length - 1].click()

      ;(await waitFor('[data-testid="PageStepOption"]')).click()
      ;(await waitFor('[data-testid="ResourceIndexLayout__ResourceList__GridList__AddButton"]')).click()

      const nameInput = await waitFor('input[data-testid="NewPageModalForm__NameInput"]')
      const submit = await waitFor('[data-testid="NewPageModalForm__SubmitButton"]')
      setInput(nameInput, name)
      await wait(400)
      submit.click()
      await wait(2500)

      await waitFor('.react-flow__node-showPageStep')
      const nodes = document.querySelectorAll('.react-flow__node-showPageStep')
      const node = nodes[nodes.length - 1]

      // grab the public url now - the workflow canvas is the only place it appears
      const previewUrl =
        node.querySelector('a[href*="preview=true"]')?.href ||
        [...document.querySelectorAll('a[href*="preview=true"]')].pop()?.href ||
        null
      this.lastPreviewUrl = previewUrl

      const link = node.querySelector('a[data-testid="ShowPageStepFlowNode__titleLink"]')
      if (!link) throw new Error('page step created but no title link to open it')
      link.click()

      await waitFor('#react-editor-iframe')
      await wait(1500)
      const ctx = await this.ctx()
      return { pageId: ctx.pageId, editorUrl: location.href, previewUrl, name }
    },

    /**
     * Blog posts. ClickFunnels opens the post editor in a dialog on the posts
     * list, so the flow is: create on the new post form, then open from the list.
     */

    /** Run on /account/blogs/<blogId>/posts/new - fills the form and submits */
    async createBlogPost(title) {
      if (!location.pathname.includes('/posts/new')) {
        throw new Error('run createBlogPost on the new blog post form')
      }
      while (document.readyState !== 'complete') await wait(250)
      const input = await waitFor('input[data-testid="blogs/post_title"]')
      setInput(input, title)
      await wait(400)

      const submit = [...document.querySelectorAll('button')].find(b =>
        /create post/i.test(b.textContent || ''),
      )
      if (!submit) throw new Error('no "Create post" button on this form')
      submit.click()

      // the form navigates, so the caller reloads the bridge on the posts list
      return { submitted: title, next: 'reload the bridge, then CF.openBlogPost(0)' }
    },

    /**
     * Run on /account/blogs/<blogId>/posts - opens a post's content editor.
     * Index 0 is the top of the list, which is the most recently updated post.
     */
    async openBlogPost(index = 0) {
      while (document.readyState !== 'complete') await wait(250)
      await waitFor('a[data-testid="edit-post-content"]')
      const buttons = document.querySelectorAll('a[data-testid="edit-post-content"]')
      if (!buttons[index]) throw new Error(`no post at index ${index}, found ${buttons.length}`)
      buttons[index].click()

      await waitFor('#react-editor-iframe')
      await wait(2000)
      const ctx = await this.ctx()
      return { pageId: ctx.pageId, isTemplateEditor: ctx.isTemplateEditor }
    },

    // ----------------------------------------------------------------- build

    /**
     * Turn FunnelWind markup into a ClickFunnels PageTree, using the same
     * renderer and parser the extension uses.
     */
    async build(markup) {
      if (!markup || !/<cf-/.test(markup)) throw new Error('that does not look like FunnelWind markup')
      const { elements, parser } = await loadAssets()

      document.getElementById(FRAME_ID)?.remove()
      const iframe = document.createElement('iframe')
      iframe.id = FRAME_ID
      // real desktop width so percentage widths resolve the way they will on the page
      iframe.style.cssText =
        'position:fixed;left:-99999px;top:0;width:1200px;height:3000px;border:0;opacity:0;'
      document.body.appendChild(iframe)

      const doc = iframe.contentDocument
      doc.open()
      doc.write('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>')
      doc.close()
      for (const src of [parser, elements]) {
        const s = doc.createElement('script')
        s.textContent = src
        doc.head.appendChild(s)
      }

      const wrapped = /<cf-page[\s>]/i.test(markup) ? markup : `<cf-page>${markup}</cf-page>`
      const mount = doc.createElement('div')
      mount.innerHTML = wrapped
      doc.body.appendChild(mount)
      iframe.contentWindow.FunnelWind.init()
      await wait(400)

      const root = doc.querySelector('[data-type="ContentNode"]')
      if (!root) throw new Error('markup did not render - check for a typo in a cf-* tag')

      this.pageTree = iframe.contentWindow.CFPageTreeParser.parsePageTree(root)
      this.lastMarkup = wrapped

      const leftovers = [...doc.querySelectorAll('*')]
        .map(e => e.tagName.toLowerCase())
        .filter(t => t.startsWith('cf-'))
      const count = sel => doc.querySelectorAll(sel).length

      return {
        sections: count('[data-type="SectionContainer/V1"]'),
        rows: count('[data-type="RowContainer/V1"]'),
        columns: count('[data-type="ColContainer/V1"]'),
        flex: count('[data-type="FlexContainer/V1"]'),
        elements: count('[data-type]') ,
        unrendered: [...new Set(leftovers)],
      }
    },

    /** Blog posts and lessons need the template shape, funnel pages do not */
    _toTemplateTree(tree) {
      const uid = () =>
        crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(16).slice(2)
      const out = JSON.parse(JSON.stringify(tree))
      out.content.type = 'TemplateNodeContent'
      ;(out.content.children || []).forEach(c => {
        if (c.type === 'SectionContainer/V1') c.slotName = 'content_body'
      })
      out.popup = { type: 'TemplateNodePopup', id: out.popup?.id || uid(), version: 0 }
      return out
    },

    /**
     * Write the PageTree into the page whose editor is open.
     * ClickFunnels stores it as {"page_tree": "<stringified tree>"} - a bare tree
     * uploads happily and then renders as an empty page.
     */
    async push(tree, options = {}) {
      const { reload = true, reloadDelay = 3000 } = options
      const ctx = await this.ctx()
      if (!ctx.pageId) throw new Error('no page id - open the page editor first')

      let data = tree || this.pageTree
      if (!data) throw new Error('call build() first')
      if (ctx.isTemplateEditor) data = this._toTemplateTree(data)

      const urls = await fetch(
        `https://${ctx.subdomain}.myclickfunnels.com/account/editor/pages/${ctx.pageId}/presigned_put_urls`,
      ).then(r => r.json())

      const body = JSON.stringify({ page_tree: JSON.stringify(data) })
      const put = url =>
        fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        }).then(r => r.status)

      const live = await put(urls.live_data_put_url)
      const draft = urls.draft_data_put_url ? await put(urls.draft_data_put_url) : null

      // Refresh the canvas so the change shows up without anyone touching anything.
      // Reloading the editor iframe rather than the tab keeps this bridge alive, and
      // keeps the dialog open for blog posts and lessons. Scheduled rather than
      // awaited so this call returns its result first.
      let reloading = null
      if (reload) {
        const frame = document.querySelector('#react-editor-iframe')
        setTimeout(() => {
          if (frame) frame.src = frame.src
          else location.reload()
        }, reloadDelay)
        reloading = frame ? `editor in ${reloadDelay}ms` : `tab in ${reloadDelay}ms`
      }

      return { pageId: ctx.pageId, live, draft, bytes: body.length, reloading }
    },

    /**
     * The public url for the page, so the result can be looked at.
     * The funnel workflow canvas is where ClickFunnels renders these, so this
     * finds them there; elsewhere it returns whatever addPage() captured.
     */
    async previewUrl() {
      const onPage = [...document.querySelectorAll('a[href*="preview=true"]')].pop()?.href
      return onPage || this.lastPreviewUrl || null
    },
  }

  window.CF = CF
  console.log('CF bridge ready - try await CF.ctx()')
})()
