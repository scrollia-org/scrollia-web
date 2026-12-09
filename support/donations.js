(() => {
  const config = window.DONATIONS_CONFIG ?? {};
  const project = typeof config.projectName === "string" && config.projectName.trim()
    ? config.projectName.trim() : "Scrollia";
  const app = document.querySelector("#donation-app");
  const empty = document.querySelector("#donation-empty");
  let method = null;
  let selectedCrypto = 0;
  let cascadeOptIn = false;
  let cascadeShare = Number(config.cascade?.defaultShare) > 0 ? Number(config.cascade.defaultShare) : 20;
  let cascadeShares = null;

  const t = (key, fallback) => window.scrolliaI18n?.t(key) ?? fallback;
  const text = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");

  function localized(value) {
    if (typeof value === "string") return value.trim();
    if (!value || typeof value !== "object" || Array.isArray(value)) return "";
    const lang = window.scrolliaI18n?.lang() ?? "en";
    const selected = value[lang] ?? value[lang.split("-")[0]] ?? value.en ?? Object.values(value)[0];
    return typeof selected === "string" ? selected.trim() : "";
  }

  const ICONS = {
    heart: ["M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"],
    book: ["M4 4h6a4 4 0 0 1 4 4v12a4 4 0 0 0-4-4H4z M20 4h-2a4 4 0 0 0-4 4v12a4 4 0 0 1 4-4h2z"],
    cascade: ["M12 3v5 M12 8l-6 4 M12 8l6 4 M6 12v4 M18 12v4 M3 20h6 M15 20h6 M3 16h6 M15 16h6"],
    card: ["M3 5.5h18v13H3z M3 9.5h18 M6 15h4"],
    coins: ["M12 3c4.97 0 9 1.34 9 3s-4.03 3-9 3-9-1.34-9-3 4.03-3 9-3z M3 6v4c0 1.66 4.03 3 9 3s9-1.34 9-3V6 M3 10v4c0 1.66 4.03 3 9 3s9-1.34 9-3v-4 M3 14v4c0 1.66 4.03 3 9 3s9-1.34 9-3v-4"],
    server: ["M4 4h16v6H4z M4 14h16v6H4z M8 7h.01 M8 17h.01 M12 7h5 M12 17h5"],
    edit: ["M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20z M13.5 8l3 3"],
    globe: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c3 3.6 3 14.4 0 18 M12 3c-3 3.6-3 14.4 0 18"],
    copy: ["M9 9h11v11H9z M4 15V4h11"],
    wallet: ["M3 6h16a2 2 0 0 1 2 2v11H5a2 2 0 0 1-2-2V6z M3 6V4h13 M16 12h5v5h-5a2.5 2.5 0 0 1 0-5z"],
    external: ["M14 4h6v6 M20 4l-9 9 M18 13v7H4V6h7"],
    qr: ["M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h2v2h-2z M18 14h2v6h-6v-2"],
    shield: ["M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M8.5 12l2.2 2.2 4.8-5"],
    check: ["M5 12l4 4L19 6"],
    arrow: ["M5 12h14 M13 6l6 6-6 6"],
    coffee: ["M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8z M16 10h2a2.5 2.5 0 0 1 0 5h-2 M7 22h8"],
    repeat: ["M17 2l4 4-4 4 M3 11V9a3 3 0 0 1 3-3h15 M7 22l-4-4 4-4 M21 13v2a3 3 0 0 1-3 3H3"],
    code: ["M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18"],
  };

  function icon(name, className = "") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", `donation-icon ${className}`.trim());
    svg.setAttribute("aria-hidden", "true");
    (ICONS[name] ?? ICONS.heart).forEach((path) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", "path");
      node.setAttribute("d", path);
      svg.append(node);
    });
    return svg;
  }

  const BRAND_ICONS = {
    usdc: "crypto/usdc",
    usdt: "crypto/usdt",
    btc: "crypto/btc",
    bitcoin: "crypto/btc",
    eth: "crypto/eth",
    ethereum: "crypto/eth",
    xmr: "crypto/xmr",
    monero: "crypto/xmr",
    github: "providers/github",
    kofi: "providers/kofi",
    liberapay: "providers/liberapay",
    stripe: "providers/stripe",
    wikimediafoundation: "providers/wikimediafoundation",
  };

  function brandIcon(name) {
    const path = BRAND_ICONS[name];
    if (!path) return null;
    const image = element("img", "donation-brand-icon");
    image.src = `icons/${path}.svg`;
    image.alt = "";
    image.width = 32;
    image.height = 32;
    image.decoding = "async";
    return image;
  }

  function brandOrLineIcon(name) {
    return brandIcon(name) ?? icon(name);
  }

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  }

  function contactLink() {
    const email = typeof config.contactEmail === "string" ? config.contactEmail.trim() : "";
    const link = element("a", null, email);
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) link.href = `mailto:${email}`;
    return link;
  }

  function appendTemplate(node, template, values) {
    template.split(/(\{\w+\})/).forEach((part) => {
      const key = part.match(/^\{(\w+)\}$/)?.[1];
      if (key && values[key] instanceof Node) node.append(values[key]);
      else if (key) node.append(values[key] ?? "");
      else node.append(part);
    });
  }

  function paymentUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" ? url.href : null;
    } catch (_) {
      return null;
    }
  }

  function paymentLinks() {
    return (Array.isArray(config.paymentLinks) ? config.paymentLinks : [])
      .filter((item) => item && typeof item.name === "string" && paymentUrl(item.url))
      .map((item) => ({ ...item, url: paymentUrl(item.url) }));
  }

  function channels() {
    return (Array.isArray(config.crypto) ? config.crypto : []).filter((channel) =>
      channel && typeof channel.name === "string" && typeof channel.symbol === "string"
      && typeof channel.network === "string" && typeof channel.address === "string"
      && /^[A-Za-z0-9]{20,160}$/.test(channel.address.trim()));
  }

  function cascadeRecipients() {
    return (Array.isArray(config.cascade?.recipients) ? config.cascade.recipients : [])
      .filter((item) => item && typeof item.name === "string" && paymentUrl(item.url))
      .map((item) => ({ ...item, url: paymentUrl(item.url) }));
  }

  function normalizedPercents(weights) {
    const safe = weights.map((value) => Math.max(0, Number(value) || 0));
    const sum = safe.reduce((acc, value) => acc + value, 0);
    const values = sum > 0 ? safe : safe.map(() => 1);
    const divisor = sum > 0 ? sum : safe.length;
    const raw = values.map((value) => value * 100 / divisor);
    const result = raw.map(Math.floor);
    const remainder = 100 - result.reduce((acc, value) => acc + value, 0);
    raw.map((value, index) => ({ index, fraction: value - result[index] }))
      .sort((a, b) => b.fraction - a.fraction)
      .slice(0, remainder)
      .forEach(({ index }) => { result[index]++; });
    return result;
  }

  function cascadeMoney(value) {
    return money(value, config.cascade?.currency);
  }

  function money(value, code, whole = false) {
    const currency = /^[A-Z]{3}$/.test(code) ? code : "USD";
    const lang = window.scrolliaI18n?.lang() ?? "en";
    try {
      return new Intl.NumberFormat(lang, {
        style: "currency", currency, maximumFractionDigits: whole ? 0 : 2, useGrouping: "always",
      }).format(value);
    } catch (_) {
      return `${currency} ${Number(value).toFixed(2)}`;
    }
  }

  function renderQr(container, payload, label) {
    if (!window.qrcodegen) return false;
    try {
      const qr = window.qrcodegen.QrCode.encodeText(payload, window.qrcodegen.QrCode.Ecc.MEDIUM);
      const border = 4;
      const scale = 4;
      const canvas = element("canvas", "donation-qr__canvas");
      canvas.width = (qr.size + border * 2) * scale;
      canvas.height = canvas.width;
      canvas.setAttribute("aria-hidden", "true");
      const context = canvas.getContext("2d");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#000";
      for (let y = 0; y < qr.size; y++) {
        for (let x = 0; x < qr.size; x++) {
          if (qr.getModule(x, y)) {
            context.fillRect((x + border) * scale, (y + border) * scale, scale, scale);
          }
        }
      }
      container.setAttribute("role", "img");
      container.setAttribute("aria-label", label);
      container.append(canvas);
      return true;
    } catch (_) {
      return false;
    }
  }

  async function copyText(value, status, button) {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
    } catch (_) {
      const area = element("textarea");
      area.value = value;
      area.readOnly = true;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      let copied = false;
      try { copied = document.execCommand("copy"); } catch (_) {}
      area.remove();
      if (!copied) {
        window.prompt(t("support.copyManual", "Copia el valor manualmente:"), value);
        status.textContent = t("support.copyManualStatus", "Selecciona y copia el valor mostrado.");
        return;
      }
    }
    status.textContent = t("support.copied", "Copiado. Comprueba el valor antes de enviar.");
    if (button) showCopied(button);
  }

  /* The button itself confirms the copy for two seconds: soft tint and a
     check that draws itself; the label stays. A grey line under it was easy to miss. */
  function showCopied(button) {
    clearTimeout(Number(button.dataset.timer));
    button.classList.add("is-copied");
    button.querySelector("svg").replaceWith(icon("check"));
    button.dataset.timer = String(setTimeout(() => {
      button.classList.remove("is-copied");
      button.querySelector("svg").replaceWith(icon("copy"));
    }, 2000));
  }

  function copyButton(value, status, kind = "address") {
    const key = { memo: "support.copyMemo", contract: "support.copyContract" }[kind] ?? "support.copyAddress";
    const fallback = { memo: "Copiar memo", contract: "Copiar contrato" }[kind] ?? "Copiar dirección";
    const button = element("button", "btn btn--secondary");
    button.type = "button";
    button.append(icon("copy"), element("span", null, t(key, fallback)));
    button.addEventListener("click", () => copyText(value, status, button));
    return button;
  }

  function methodButton(value) {
    const selected = method === value;
    const button = element("button", "donation-method");
    button.type = "button";
    button.dataset.method = value;
    button.setAttribute("aria-pressed", String(selected));
    button.setAttribute("aria-controls", "donation-method-panel");
    button.classList.toggle("is-selected", selected);
    const online = value === "online";
    button.textContent = t(online ? "support.online" : "support.crypto", online ? "Pago online" : "Cripto");
    button.addEventListener("click", () => {
      method = value;
      render();
      app.querySelector(`[data-method="${value}"]`)?.focus();
    });
    return button;
  }

  function externalLink(item, className, label) {
    const link = element("a", className);
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(element("span", null, label), icon("external"));
    return link;
  }

  function providerNote(item) {
    const note = localized(item.note) || (item.noteKey ? t(item.noteKey, "") : "");
    const kindKey = { "one-time": "support.kindOneTime", recurring: "support.kindRecurring", both: "support.kindBoth" }[item.kind];
    return note || (kindKey ? t(kindKey, "") : "");
  }

  /* One highlighted channel (the recommended one, else the first); the others are
     a line of links, and fees live in a disclosure instead of leading the page. */
  function onlinePanel(items) {
    const panel = element("div", "donation-online");
    const featured = items.find((item) => item.recommended) ?? items[0];
    const others = items.filter((item) => item !== featured);

    const lead = element("div", "donation-featured");
    const mark = element("span", "donation-featured__mark");
    const brand = brandIcon(featured.icon);
    mark.append(brand ?? icon(featured.icon ?? "heart"));
    const name = element("p", "donation-featured__name", featured.name);
    if (featured.recommended) name.append(element("span", "donation-badge", t("support.recommended", "Recomendado")));
    const intro = element("div");
    intro.append(name);
    const note = providerNote(featured);
    if (note) intro.append(element("p", "donation-featured__note", note));
    lead.append(mark, intro);
    panel.append(lead);
    panel.append(externalLink(featured, "btn btn--primary donation-featured__action",
      text(t("support.donateWith", "Donar con {provider}"), { provider: featured.name })));

    if (others.length) {
      const also = element("p", "donation-also");
      also.append(element("span", null, t("support.alsoLabel", "También:")));
      others.forEach((item, index) => {
        if (index) also.append(element("span", "donation-also__sep", "·"));
        also.append(externalLink(item, "donation-also__link", item.name));
      });
      panel.append(also);
    }

    const compare = element("details", "donation-disclosure");
    compare.append(element("summary", null, t("support.whichOne", "¿Cuál me conviene?")));
    const list = element("dl", "donation-compare");
    items.forEach((item) => {
      list.append(element("dt", null, item.name), element("dd", null, providerNote(item)));
    });
    compare.append(list, element("p", "donation-external", t("support.external", "Sitio externo · pestaña nueva ↗")));
    panel.append(compare);
    return panel;
  }

  function cascadeOption() {
    const recipients = cascadeRecipients();
    const threshold = Number(config.cascade?.threshold);
    const disabled = element("span");
    disabled.hidden = true;
    if (config.cascade?.enabled === false || !recipients.length || !(threshold > 0)) return disabled;
    if (!cascadeShares || cascadeShares.length !== recipients.length) {
      cascadeShares = normalizedPercents(recipients.map((item) => Number(item.share) > 0 ? item.share : 1));
    }

    const section = element("section", "donation-cascade-option");
    const check = element("label", "donation-check");
    const toggle = element("input");
    toggle.id = "donation-cascade-toggle";
    toggle.type = "checkbox";
    toggle.checked = cascadeOptIn;
    const sentence = element("span");
    const shareLabel = () => text(t("support.cascadeCheck", "Destinar el {share} % de esta donación al fondo en cascada"),
      { share: cascadeShare });
    sentence.textContent = shareLabel();
    check.append(toggle, sentence);
    section.append(check);

    const about = element("details", "donation-disclosure");
    about.append(element("summary", null, t("support.cascadeWhat", "¿Qué es el fondo en cascada?")));
    about.append(element("p", "donation-cascade-option__note", t("support.cascadeHeld",
      "Scrollia recibe la donación y reserva temporalmente esta parte. No sale directamente de tu cartera hacia las fuentes.")));
    const details = element("div", "donation-cascade-option__details");
    const top = element("div", "donation-cascade-option__top");
    const shareBox = element("div", "donation-cascade-share-box");
    const shareText = element("label", "donation-cascade-option__share-label");
    shareText.htmlFor = "donation-cascade-share";
    shareText.append(element("span", null, t("support.cascadePart", "Parte destinada al fondo")));
    const output = element("output", "donation-cascade-option__share", `${cascadeShare} %`);
    output.htmlFor = "donation-cascade-share";
    shareText.append(output);
    const slider = element("input", "donation-cascade-option__slider");
    slider.id = "donation-cascade-share";
    slider.type = "range";
    slider.min = "1";
    slider.max = "100";
    slider.step = "1";
    slider.value = String(cascadeShare);
    slider.setAttribute("aria-label", t("support.cascadePart", "Parte destinada al fondo"));
    shareBox.append(shareText, slider);

    const current = Math.max(0, Number(config.cascade?.current) || 0);
    const progress = element("div", "donation-cascade-fund");
    const progressText = element("p", "donation-cascade-fund__status", text(
      t("support.cascadeFundStatus", "Fondo: {current} de {threshold} · el envío se hará al alcanzar el umbral"),
      { current: cascadeMoney(current), threshold: cascadeMoney(threshold) },
    ));
    const track = element("div", "donation-cascade-fund__track");
    track.setAttribute("aria-hidden", "true");
    const fill = element("span");
    fill.style.width = `${Math.min(100, current * 100 / threshold)}%`;
    track.append(fill);
    progress.append(progressText, track);
    top.append(shareBox, progress);
    details.append(top);

    const distribution = element("div", "donation-cascade-distribution");
    distribution.append(
      element("h4", null, t("support.cascadeDistribution", "Reparto previsto cuando se liquide el fondo")),
      element("p", "donation-cascade-distribution__basis", t("support.cascadeBasis",
        "Calculado según cuánto material de cada fuente usa Scrollia.")),
    );
    const list = element("ul", "donation-cascade-distribution__list");
    recipients.forEach((item, index) => {
      const row = element("li", "donation-cascade-recipient");
      const bar = element("span", "donation-cascade-recipient__bar");
      bar.setAttribute("aria-hidden", "true");
      const fill = element("span");
      fill.style.width = `${cascadeShares[index]}%`;
      bar.append(fill);
      row.append(
        element("span", "donation-cascade-recipient__name", item.name),
        element("strong", "donation-cascade-recipient__share", `${cascadeShares[index]} %`),
        bar,
      );
      list.append(row);
    });
    distribution.append(list);
    details.append(distribution);

    details.append(element("p", "donation-cascade-option__note", t("support.cascadeNoExtra",
      "No es un cargo adicional ni cambia el total de tu donación. Los envíos y sus comprobantes se publicarán.")));
    about.append(details);
    section.append(about);

    toggle.addEventListener("change", () => { cascadeOptIn = toggle.checked; });
    slider.addEventListener("input", () => {
      cascadeShare = Number(slider.value);
      output.textContent = `${cascadeShare} %`;
      sentence.textContent = shareLabel();
    });
    return section;
  }

  function cryptoDetail(channel) {
    const address = channel.address.trim();
    const detail = element("article", "donation-crypto-detail");
    const visual = element("div", "donation-crypto-visual");
    const qr = element("div", "donation-qr");
    // Plain address, no "bitcoin:"/"ethereum:" URI: exchange scanners reject the prefix.
    const hasQr = renderQr(qr, address, text(t("support.qrLabel", "Código QR para donar {asset} por {network}"), {
      asset: channel.symbol, network: channel.network,
    }));
    if (hasQr) {
      const caption = element("p", "donation-crypto-visual__caption");
      caption.textContent = t("support.scan", "Escanea con tu cartera");
      visual.append(qr, caption);
      detail.append(visual);
    }

    const content = element("div", "donation-crypto-content");
    content.append(element("p", "donation-crypto-label", text(t("support.addressFor", "Dirección {asset} · red {network}"), {
      asset: channel.symbol, network: channel.network,
    })));
    content.append(element("code", "donation-address", address));

    const status = element("p", "donation-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const actions = element("div", "donation-actions");
    // No "Open wallet" link: on desktop it usually does nothing, and copying or
    // scanning is the path every wallet supports (docs/DESIGN.md §26.9).
    actions.append(copyButton(address, status));
    content.append(actions);

    if (typeof channel.memo === "string" && channel.memo.trim()) {
      const memo = channel.memo.trim();
      const label = typeof channel.memoLabel === "string" && channel.memoLabel.trim()
        ? channel.memoLabel.trim() : t("support.memo", "Memo / destination tag");
      content.append(element("p", "donation-memo__label", label));
      content.append(element("code", "donation-address", memo));
      const memoActions = element("div", "donation-actions");
      memoActions.append(copyButton(memo, status, "memo"));
      content.append(memoActions);
    }

    if (channel.tokenContract) {
      content.append(element("p", "donation-token-note", text(
        t("support.tokenQrNote", "El QR contiene la dirección. Selecciona {asset} en tu cartera."),
        { asset: channel.symbol },
      )));
      const token = element("details", "donation-disclosure donation-token");
      const summary = element("summary");
      summary.textContent = t("support.contractTitle", "Contrato del token");
      token.append(summary);
      token.append(element("p", "donation-token__standard", text(
        t("support.contractLabel", "{standard} · contrato"), { standard: channel.tokenStandard ?? "Token" },
      )));
      token.append(element("code", "donation-address", channel.tokenContract));
      const contractActions = element("div", "donation-actions");
      contractActions.append(copyButton(channel.tokenContract, status, "contract"));
      const explorer = paymentUrl(channel.contractUrl);
      if (explorer) {
        const link = element("a", "btn btn--secondary");
        link.href = explorer;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.append(icon("external"), element("span", null, t("support.viewContract", "Ver en el explorador")));
        contractActions.append(link);
      }
      token.append(contractActions);
      content.append(token);
    }

    content.append(element("p", "donation-warning", text(
      t("support.cryptoWarning", "Envía solo {asset} por la red {network}. La transacción no se puede deshacer."),
      { asset: channel.symbol, network: channel.network },
    )));
    content.append(element("p", "donation-network-fee", text(
      t("support.networkFee", "{project} no cobra comisión; la red puede aplicar una tarifa variable."), { project },
    )));
    content.append(status);
    detail.append(content);
    return detail;
  }

  /* One button per asset (USDC appears once even on two networks); the network
     is a second, smaller choice shown only when the asset has more than one. */
  function cryptoPanel(items) {
    const panel = element("div");
    const current = items[selectedCrypto];
    const assets = [...new Set(items.map((channel) => channel.symbol))];
    const choose = (index, selector) => {
      selectedCrypto = index;
      render();
      app.querySelector(selector)?.focus();
    };

    const options = element("div", "donation-crypto-options");
    options.setAttribute("role", "group");
    options.setAttribute("aria-label", t("support.chooseCrypto", "Elige la moneda"));
    assets.forEach((symbol) => {
      const first = items.findIndex((channel) => channel.symbol === symbol);
      const channel = items[first];
      const selected = current.symbol === symbol;
      const button = element("button", "donation-crypto-option");
      button.type = "button";
      button.dataset.asset = symbol;
      button.setAttribute("aria-pressed", String(selected));
      button.classList.toggle("is-selected", selected);
      const mark = element("span", "donation-crypto-option__mark");
      const brand = brandIcon(channel.icon);
      mark.append(brand ?? document.createTextNode(channel.mark || symbol));
      button.append(mark, element("strong", null, symbol));
      button.title = channel.name;
      button.addEventListener("click", () => {
        if (!selected) choose(first, `[data-asset="${symbol}"]`);
      });
      options.append(button);
    });
    panel.append(options);

    const networks = items.map((channel, index) => ({ channel, index })).filter(({ channel }) => channel.symbol === current.symbol);
    if (networks.length > 1) {
      const row = element("div", "donation-networks");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", t("support.chooseNetwork", "Red"));
      row.append(element("span", null, t("support.chooseNetwork", "Red")));
      networks.forEach(({ channel, index }) => {
        const button = element("button", "donation-network", channel.network);
        button.type = "button";
        button.dataset.channel = String(index);
        button.setAttribute("aria-pressed", String(index === selectedCrypto));
        button.classList.toggle("is-selected", index === selectedCrypto);
        button.addEventListener("click", () => choose(index, `[data-channel="${index}"]`));
        row.append(button);
      });
      panel.append(row);
    }
    panel.append(cryptoDetail(current));
    return panel;
  }

  /* «What your support does»: concrete costs in big numbers. Only real figures
     belong here (config.impactExamples); the section hides without them. */
  function renderImpact() {
    const root = document.querySelector("[data-donation-impact]");
    root.replaceChildren();
    const items = (Array.isArray(config.impactExamples) ? config.impactExamples : [])
      .filter((item) => item && (localized(item.text) || item.textKey));
    root.hidden = !items.length;
    if (root.hidden) return;
    root.append(element("h2", null, t("support.impactTitle", "Qué hace tu apoyo")));
    root.lastChild.id = "donation-impact-title";
    const list = element("ul", "donation-impact__list");
    items.slice(0, 3).forEach((item) => {
      const entry = element("li");
      const figure = typeof item.amount === "number" ? money(item.amount, item.currency, true) : localized(item.figure);
      entry.append(element("strong", null, figure), element("span", null, localized(item.text) || t(item.textKey, "")));
      list.append(entry);
    });
    root.append(list);
  }

  /* Real catalog figures from GET /site, the same source as the landing page. */
  let site = null;
  function renderFacts() {
    const root = document.querySelector("[data-donation-facts]");
    if (!site) { root.hidden = true; return; }
    const lang = window.scrolliaI18n?.lang() ?? "en";
    const number = (n) => new Intl.NumberFormat(lang).format(n);
    root.textContent = text(t("support.facts", "{works} obras · {languages} idiomas · sin anuncios"), {
      works: number(site.works), languages: number(Object.keys(site.languages ?? {}).length),
    });
    root.hidden = false;
  }

  function apiBase() {
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    return local ? "http://127.0.0.1:8000" : document.querySelector('meta[name="scrollia-api"]')?.content;
  }

  async function loadSite() {
    const base = apiBase();
    if (!base) return;
    try {
      const res = await fetch(`${base}/site?limit=1`);
      if (!res.ok) return;
      const data = await res.json();
      if (Number.isFinite(data.works) && data.languages) site = data;
      renderFacts();
    } catch (_) {}
  }

  /* Public accounts from the donation watcher (GET /donations/fund): balance per
     wallet and monthly USD received, never single donations. config.ledger only
     feeds the design preview and wins when present. Hidden until something has
     arrived, and whenever the API is unreachable. */
  let fund = null;

  async function loadFund() {
    const base = apiBase();
    if (!base) return;
    try {
      const res = await fetch(`${base}/donations/fund`);
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data.assets) || !data.totals) return;
      const arrived = data.assets.some((a) => Number(a.received) > 0 || a.pending_count > 0);
      fund = arrived ? data : null;
      renderLedger();
    } catch (_) {}
  }

  function formatDate(value, options) {
    const date = new Date(value.includes("T") ? value : `${value}${value.length === 7 ? "-01" : ""}T12:00:00Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(window.scrolliaI18n?.lang() ?? "en", { timeZone: "UTC", ...options }).format(date);
  }

  function renderLedger() {
    const root = document.querySelector("[data-donation-ledger]");
    const ledger = config.ledger ?? fund;
    root.replaceChildren();
    root.hidden = !ledger || !ledger.totals;
    document.querySelector("[data-donation-ledger-link]").hidden = root.hidden;
    if (root.hidden) return;
    const cur = ledger.currency;

    root.append(element("h2", null, t("support.ledgerTitle", "Cuentas claras")));
    root.lastChild.id = "donation-ledger-title";
    root.append(element("p", "donation-section-intro", t("support.ledgerIntro",
      "Todo lo que entra y sale, con sus comprobantes. Nunca se publica quién dona ni cuánto da cada persona.")));

    const stats = element("dl", "donation-stats");
    [
      ["support.ledgerReceived", "Recibido", ledger.totals.received],
      // Costs include what the founder paid out of pocket, so not "spent" from donations.
      ["support.ledgerCosts", "Costes de Scrollia", ledger.totals.spent],
      ["support.ledgerSources", "Enviado a las fuentes", ledger.totals.toSources],
    ].forEach(([key, fallback, value]) => {
      if (typeof value !== "number") return;
      const item = element("div");
      // Cents while amounts are small: $1.50 must not read as $2.
      item.append(element("dt", null, t(key, fallback)), element("dd", null, money(value, cur, value >= 100)));
      stats.append(item);
    });
    root.append(stats);
    if (ledger.since) {
      const since = formatDate(ledger.since, { month: "long", year: "numeric" });
      // With costs, both start dates: donations began long after the first cost.
      root.append(element("p", "donation-ledger__since", ledger.costs_since && typeof ledger.totals.spent === "number"
        ? text(t("support.ledgerSinceBoth", "Donaciones desde {donations}, después de comisiones; costes desde {costs}."), {
          donations: since, costs: formatDate(ledger.costs_since.slice(0, 7), { month: "long", year: "numeric" }) })
        : text(t("support.ledgerSince", "Desde {date}, después de comisiones."), { date: since })));
    }

    // Who paid the costs, and what the figure leaves out (docs/DESIGN.md §26.10).
    const notes = [];
    const spent = ledger.totals.spent;
    const founder = ledger.totals.paid_by_founder;
    if (typeof spent === "number" && spent > 0 && typeof founder === "number" && founder > 0) {
      notes.push(founder >= spent
        ? t("support.ledgerFounderAll", "Hasta ahora los costes los ha pagado el fundador de su bolsillo: las donaciones siguen íntegras en la cartera.")
        : text(t("support.ledgerFounderPart", "De esos costes, {amount} los pagó el fundador de su bolsillo."),
          { amount: money(founder, cur) }));
    }
    if (Array.isArray(ledger.unmeasured) && ledger.unmeasured.includes("ai")) {
      notes.push(t("support.ledgerUnmeasuredAi", "No incluye lo que cuesta la IA (tokens para traducir y programar), que no se mide."));
    }
    if (notes.length) root.append(element("p", "donation-ledger__note", notes.join(" ")));

    renderWallets(root, ledger);

    const months = Array.isArray(ledger.months) ? ledger.months.slice(-12) : [];
    if (months.length) {
      const heading = element("div", "donation-ledger__heading");
      const legend = element("p", "donation-legend");
      const legendIn = element("span", "donation-legend__in", t("support.ledgerIn", "Entradas"));
      const legendOut = element("span", "donation-legend__out", t("support.ledgerOut", "Salidas"));
      legend.append(legendIn);
      if (months.some((m) => typeof m.out === "number")) legend.append(legendOut);
      heading.append(element("h3", null, t("support.ledgerMonths", "Mes a mes")), legend);
      root.append(heading);
      const max = Math.max(1, ...months.flatMap((m) => [m.in || 0, m.out || 0]));
      const scale = element("p", "donation-months__max", money(max, cur, true));
      scale.setAttribute("aria-hidden", "true");
      root.append(scale);
      const chart = element("ol", "donation-months");
      months.forEach((m) => {
        const label = formatDate(m.month, { month: "short" });
        const col = element("li");
        col.setAttribute("aria-label", `${formatDate(m.month, { month: "long", year: "numeric" })}: `
          + `${t("support.ledgerIn", "Entradas")} ${money(m.in || 0, cur)}, `
          + `${t("support.ledgerOut", "Salidas")} ${money(m.out || 0, cur)}`);
        const bars = element("span", "donation-months__bars");
        bars.setAttribute("aria-hidden", "true");
        [["in", m.in], ["out", m.out]].filter(([kind, value]) => kind === "in" || typeof value === "number")
          .forEach(([kind, value]) => {
          const bar = element("span", `donation-months__bar donation-months__bar--${kind}`);
          bar.style.height = `${Math.max(2, (value || 0) * 100 / max)}%`;
          bars.append(bar);
        });
        const name = element("span", "donation-months__label", label);
        name.setAttribute("aria-hidden", "true");
        // Exact values on hover or keyboard focus; the aria-label already reads them.
        col.tabIndex = 0;
        const tip = element("span", "donation-months__tip");
        tip.setAttribute("aria-hidden", "true");
        tip.append(element("strong", null, formatDate(m.month, { month: "long", year: "numeric" })));
        [["in", "support.ledgerIn", "Entradas", m.in], ["out", "support.ledgerOut", "Salidas", m.out]]
          .filter(([kind, , , value]) => kind === "in" || typeof value === "number")
          .forEach(([kind, key, fallback, value]) => {
            const line = element("span", `donation-months__tip-line donation-months__tip-line--${kind}`);
            line.append(element("span", null, t(key, fallback)), element("span", null, money(value || 0, cur)));
            tip.append(line);
          });
        col.append(tip, bars, name);
        chart.append(col);
      });
      root.append(chart);
    }

    const moves = Array.isArray(ledger.movements) ? ledger.movements : [];
    if (moves.length) {
      const disclosure = element("details", "donation-disclosure donation-moves-box");
      disclosure.append(element("summary", null, text(t("support.ledgerShowMoves", "Ver los movimientos ({count})"),
        { count: moves.length })));
      const list = element("ul", "donation-moves");
      const thisYear = new Date().getUTCFullYear();
      const day = (value) => formatDate(value, { day: "numeric", month: "short",
        ...(Number(value.slice(0, 4)) !== thisYear ? { year: "numeric" } : {}) });
      const lang = window.scrolliaI18n?.lang() ?? "en";
      const number = (value, digits = 2) => new Intl.NumberFormat(lang, { maximumFractionDigits: digits }).format(value);
      const month = (value) => formatDate(value.slice(0, 7), { month: "short",
        ...(Number(value.slice(0, 4)) !== thisYear ? { year: "numeric" } : {}) });
      const estimateLabels = {
        hosting: ["support.ledgerCostHosting", "Hosting"],
        energy: ["support.ledgerCostEnergy", "Electricidad del servidor"],
        internet: ["support.ledgerCostInternet", "Parte de la conexión a internet"],
      };
      const tags = { server: "support.ledgerTagServer", payout: "support.ledgerTagPayout", editorial: "support.ledgerTagEditorial",
        fees: "support.ledgerTagFees", domain: "support.ledgerTagDomain", platform: "support.ledgerTagPlatform" };
      const addLinks = (cell, links) => links.forEach(([url, label]) => {
        const href = paymentUrl(url);
        if (!href) return;
        const link = element("a", "donation-moves__receipt");
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.append(element("span", null, label), icon("external"));
        cell.append(link);
      });
      moves.forEach((move) => {
        const row = element("li");
        // An estimate is one row per month («diciembre»); an invoice has its day.
        const estimate = estimateLabels[move.estimate];
        const when = element("time", "donation-moves__date", estimate ? month(move.date) : day(move.date));
        when.dateTime = estimate ? move.date.slice(0, 7) : move.date;
        row.append(when);
        const what = element("span", "donation-moves__what");
        what.append(element("span", null, estimate ? t(...estimate) : localized(move.label)));
        if (tags[move.kind] && !estimate) what.append(element("span", "donation-moves__tag", t(tags[move.kind], "")));
        row.append(what, element("span", "donation-moves__amount", `−${money(move.amount, cur)}`));
        const cell = element("span", "donation-moves__links");
        // Every receipt of an invoice: the redacted copy and, for the domain, the public registry record.
        const receiptLabels = { invoice: ["support.ledgerReceiptInvoice", "Factura"],
          registry: ["support.ledgerReceiptRegistry", "Registro público"] };
        if (!estimate) {
          addLinks(cell, (Array.isArray(move.receipts) ? move.receipts : [])
            .map((r) => [r.url, t(...(receiptLabels[r.kind] ?? ["support.ledgerReceipt", "Comprobante"]))]));
        }
        row.append(cell);
        list.append(row);
      });
      disclosure.append(list);
      // How each estimate is computed, once for all its months: the arithmetic in
      // full, so anyone can redo it from the public averages it cites.
      const methods = (Array.isArray(ledger.estimates) ? ledger.estimates : []).filter((e) => estimateLabels[e.id]);
      if (methods.length) {
        const box = element("div", "donation-moves__methods");
        box.append(element("p", "donation-moves__methods-title", t("support.ledgerMethodTitle", "Cómo se estima el hosting")));
        methods.forEach((e) => {
          const p = e.params || {};
          const line = element("p", "donation-moves__method");
          line.append(element("strong", null, t(...estimateLabels[e.id])), document.createTextNode(": "));
          line.append(document.createTextNode(e.id === "energy"
            ? text(t("support.ledgerMethodEnergy",
              "{watts} W × {hours} h al mes × {price} $/kWh (precio medio residencial en EE. UU.) = {monthly} al mes"),
              { watts: number(p.watts), hours: number(p.hours_per_month), price: number(p.usd_per_kwh, 3),
                monthly: money(e.monthly, cur) })
            : text(t("support.ledgerMethodInternet",
              "Tráfico del servidor {server} GB ÷ {household} GB de un hogar medio en EE. UU. × plan medio de {plan} = {monthly} al mes"),
              { server: number(p.server_gb_per_month, 1), household: number(p.household_gb_per_month, 1),
                plan: money(p.plan_usd_per_month, cur), monthly: money(e.monthly, cur) })));
          const cell = element("span", "donation-moves__links");
          addLinks(cell, (e.sources || []).map((url, i, all) => [url, all.length > 1
            ? text(t("support.ledgerSourceN", "Fuente {n}"), { n: i + 1 }) : t("support.ledgerSource", "Fuente")]));
          line.append(document.createTextNode(" "), cell);
          box.append(line);
        });
        box.append(element("p", "donation-moves__method", t("support.ledgerMethodProrated",
          "Los meses incompletos (el primero y el actual) se cuentan por días.")));
        disclosure.append(box);
      }
      root.append(disclosure);
    }

    const foot = element("p", "donation-ledger__foot");
    if (ledger.updated) {
      const withTime = ledger.updated.includes("T") ? { hour: "2-digit", minute: "2-digit", timeZone: undefined } : {};
      foot.append(document.createTextNode(text(t("support.ledgerUpdated", "Actualizado el {date}."), {
        date: formatDate(ledger.updated, { day: "numeric", month: "long", year: "numeric", ...withTime }),
      })));
    }
    const csv = paymentUrl(ledger.csv);
    if (csv) {
      const link = element("a", null, t("support.ledgerCsv", "Descargar el libro completo (CSV)"));
      link.href = csv;
      foot.append(document.createTextNode(" "), link);
    }
    if (foot.childNodes.length) root.append(foot);
  }

  /* What each wallet holds now, with a link to check it on a public explorer.
     Pending transfers are announced only as a count: the chain shows them anyway,
     and the donor who just sent one sees it arrive. */
  function renderWallets(root, ledger) {
    const wallets = Array.isArray(ledger.assets) ? ledger.assets : [];
    const shown = wallets.filter((w) => Number(w.balance) > 0 || Number(w.received) > 0 || w.pending_count > 0);
    if (!shown.length) return;
    root.append(element("h3", "donation-wallets__title", t("support.ledgerWallets", "En la cartera")));
    const lang = window.scrolliaI18n?.lang() ?? "en";
    const list = element("ul", "donation-wallets");
    shown.forEach((w) => {
      const row = element("li");
      // Stablecoins in cents; native coins (ETH, and BNB, POL… arriving through other networks) need more.
      const digits = w.symbol === "BTC" ? 8 : /^(USD|DAI)/.test(w.symbol) ? 2 : 6;
      const amount = new Intl.NumberFormat(lang, { maximumFractionDigits: digits, useGrouping: "always" })
        .format(Number(w.incoming_only ? w.received : w.balance));
      const held = element("span", "donation-wallets__amount", `${amount} ${w.symbol}`);
      if (Number(w.pending) > 0) {
        const incoming = new Intl.NumberFormat(lang, { maximumFractionDigits: digits, useGrouping: "always" })
          .format(Number(w.pending));
        held.append(element("span", "donation-wallets__incoming", text(t("support.ledgerIncoming",
          "+{amount} confirmándose"), { amount: incoming })));
      }
      // A Monero view key sees income only: say it is a total, not what the wallet holds.
      const network = w.incoming_only ? `${w.network} · ${t("support.ledgerTotalReceived", "total recibido")}` : w.network;
      row.append(held, element("span", "donation-wallets__network", network));
      const explorer = paymentUrl(w.explorer);
      if (explorer) {
        const link = element("a", "donation-wallets__check");
        link.href = explorer;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.append(element("span", null, t("support.ledgerCheck", "Comprobar")), icon("external"));
        row.append(link);
      } else {
        row.append(element("span"));
      }
      list.append(row);
    });
    root.append(list);
    const pending = wallets.reduce((n, w) => n + (w.pending_count || 0), 0);
    if (pending) {
      root.append(element("p", "donation-wallets__pending", text(t(pending === 1 ? "support.ledgerPendingOne"
        : "support.ledgerPendingMany", pending === 1 ? "1 donación se está confirmando en la red."
        : "{count} donaciones se están confirmando en la red."), { count: pending })));
    }
    const tracked = new Set(wallets.map((w) => w.id));
    if ((config.crypto ?? []).some((c) => c.id === "monero" && c.address && !tracked.has(c.id))) {
      root.append(element("p", "donation-wallets__note", t("support.ledgerUntracked",
        "Monero todavía no se cuenta aquí: sus entradas solo se ven con la clave de vista, que publicaremos.")));
    }
  }

  /* Recognition wall (docs/BACKLOG.md, «Muro y motivación»): opt-in after the
     payment settles, name or pseudonym and an optional dedication. No amounts,
     no ranking: newest first. Data from GET /donations/contributors. */
  function renderWall() {
    const root = document.querySelector("[data-donation-wall]");
    const wall = config.wall;
    const entries = Array.isArray(wall?.entries) ? wall.entries.filter((e) => e && typeof e.name === "string") : [];
    root.replaceChildren();
    root.hidden = !entries.length;
    if (root.hidden) return;

    root.append(element("p", "caption", t("support.wallTitle", "Quienes sostienen Scrollia")));
    root.lastChild.id = "donation-wall-title";

    const dedications = entries.filter((e) => localized(e.message));
    if (dedications.length) {
      const grid = element("div", "donation-dedications");
      dedications.slice(0, 2).forEach((entry) => {
        const quote = element("figure", "donation-dedication");
        quote.append(element("blockquote", null, localized(entry.message)), element("figcaption", null, entry.name));
        grid.append(quote);
      });
      root.append(grid);
    }

    const names = element("p", "donation-names");
    entries.forEach((entry, index) => {
      if (index) names.append(element("span", "donation-names__sep", " · "));
      names.append(element("span", null, entry.name));
    });
    root.append(names);
    root.append(element("p", "donation-section-intro", t("support.wallIntro",
      "Personas que donaron y quisieron aparecer, de la más reciente a la más antigua. Sin importes ni rankings.")));
    if (Number(wall.anonymous) > 0) {
      root.append(element("p", "donation-wall__anonymous", text(
        t("support.wallAnonymous", "Y {count} personas más que prefirieron no aparecer."), { count: wall.anonymous },
      )));
    }
    root.append(element("p", "donation-wall__how", t("support.wallHow",
      "Después de donar puedes elegir aparecer aquí, con tu nombre o un seudónimo y, si quieres, una dedicatoria. Puedes cambiarlo o retirarte cuando quieras.")));
  }

  function renderIdentity() {
    document.title = text(t("support.docTitle", "Apoyar {project}"), { project });
    document.querySelector('meta[name="description"]').content = text(
      t("support.description", "Cómo apoyar {project}: gratis, sin anuncios, open source."), { project },
    );
    document.querySelector("[data-donation-title]").textContent = text(
      t("support.headline", "Ayuda a que los clásicos sigan libres"), { project },
    );
    document.querySelector("[data-donation-intro]").textContent = text(
      t("support.intro", "{project} es gratis, sin anuncios y de código abierto. Lo sostienen sus lectores."),
      { project },
    );
    const purpose = document.querySelector("[data-donation-purpose]");
    purpose.textContent = localized(config.purpose);
    purpose.hidden = !purpose.textContent;
    if (typeof config.accent === "string" && config.accent.trim() && CSS.supports("color", config.accent.trim())) {
      document.querySelector(".donation-page").style.setProperty("--donation-accent", config.accent.trim());
    }
    renderImpact();
    renderFacts();
  }

  function render() {
    renderIdentity();
    renderLedger();
    renderWall();
    const links = paymentLinks();
    const crypto = channels();
    app.replaceChildren();
    empty.replaceChildren();
    appendTemplate(empty, t("support.empty", "Todavía no hay un canal de pago fijo. Si quieres ayudar ahora, escribe a {contact}."), {
      contact: contactLink(),
    });
    app.hidden = links.length + crypto.length === 0;
    empty.hidden = !app.hidden;
    if (app.hidden) return;

    if (method === "online" && !links.length) method = null;
    if (method === "crypto" && !crypto.length) method = null;
    method ??= links.length ? "online" : "crypto";
    selectedCrypto = Math.min(selectedCrypto, crypto.length - 1);

    if (links.length && crypto.length) {
      const methods = element("div", "donation-methods");
      methods.setAttribute("role", "group");
      methods.setAttribute("aria-label", t("support.howTitle", "Cómo ayudar"));
      methods.append(methodButton("online"), methodButton("crypto"));
      app.append(methods);
    }

    const panel = element("section", "donation-method-panel");
    panel.id = "donation-method-panel";
    panel.setAttribute("aria-label", t(method === "online" ? "support.online" : "support.crypto", ""));
    panel.append(method === "online" ? onlinePanel(links) : cryptoPanel(crypto));
    app.append(panel, cascadeOption());
  }

  document.addEventListener("scrollia:lang", render);
  render();
  loadSite();
  loadFund();
})();
