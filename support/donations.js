(() => {
  const config = window.DONATIONS_CONFIG ?? {};
  const project = typeof config.projectName === "string" && config.projectName.trim()
    ? config.projectName.trim() : "Scrollia";
  const app = document.querySelector("#donation-app");
  const empty = document.querySelector("#donation-empty");
  const safety = document.querySelector("#donation-safety");
  let method = null;
  let selectedCrypto = 0;
  let cascadeAmount = Number(config.cascade?.defaultAmount) > 0 ? Number(config.cascade.defaultAmount) : 20;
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

  function proportionalIntegers(total, weights) {
    const safe = weights.map((value) => Math.max(0, Number(value) || 0));
    const sum = safe.reduce((acc, value) => acc + value, 0);
    const values = sum > 0 ? safe : safe.map(() => 1);
    const divisor = sum > 0 ? sum : safe.length;
    const raw = values.map((value) => value * total / divisor);
    const result = raw.map(Math.floor);
    let remaining = total - result.reduce((acc, value) => acc + value, 0);
    const order = raw.map((value, index) => ({ index, fraction: value - result[index] }))
      .sort((a, b) => b.fraction - a.fraction);
    for (let index = 0; index < remaining; index++) result[order[index % order.length].index]++;
    return result;
  }

  function cascadeMoney(value) {
    const currency = /^[A-Z]{3}$/.test(config.cascade?.currency) ? config.cascade.currency : "USD";
    const lang = window.scrolliaI18n?.lang() ?? "en";
    try {
      return new Intl.NumberFormat(lang, { style: "currency", currency }).format(value);
    } catch (_) {
      return `${currency} ${Number(value).toFixed(2)}`;
    }
  }

  function paymentUri(channel) {
    const scheme = channel.uriScheme;
    if (!["bitcoin", "ethereum", "monero", "litecoin", "solana"].includes(scheme)) return null;
    const address = channel.address.trim();
    if (scheme === "bitcoin") return `bitcoin:${address}?label=${encodeURIComponent(project)}`;
    if (scheme === "ethereum") {
      const chain = Number.isInteger(channel.chainId) && channel.chainId > 0 ? `@${channel.chainId}` : "";
      return `ethereum:${address}${chain}`;
    }
    return `${scheme}:${address}`;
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

  async function copyText(value, status) {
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
  }

  function copyButton(value, status, kind = "address") {
    const key = { memo: "support.copyMemo", contract: "support.copyContract" }[kind] ?? "support.copyAddress";
    const fallback = { memo: "Copiar memo", contract: "Copiar contrato" }[kind] ?? "Copiar dirección";
    const button = element("button", "btn btn--secondary");
    button.type = "button";
    button.append(icon("copy"), element("span", null, t(key, fallback)));
    button.addEventListener("click", () => copyText(value, status));
    return button;
  }

  function methodButton(value, available) {
    const selected = method === value;
    const button = element("button", "donation-method");
    button.type = "button";
    button.dataset.method = value;
    button.setAttribute("aria-pressed", String(selected));
    button.setAttribute("aria-controls", "donation-method-panel");
    button.classList.toggle("is-selected", selected);
    const online = value === "online";
    const cascade = value === "cascade";
    const mark = element("span", "donation-method__mark");
    mark.append(icon(online ? "card" : cascade ? "cascade" : "coins"));
    button.append(
      mark,
      element("strong", null, t(
        online ? "support.online" : cascade ? "support.cascade" : "support.crypto",
        online ? "Pago online" : cascade ? "Donación en cascada" : "Cripto",
      )),
      element("span", "donation-method__detail", text(
        t(
          online ? "support.onlineDetail" : cascade ? "support.cascadeDetail" : "support.cryptoDetail",
          online ? "Tarjeta o servicio de pago" : cascade ? "Reparte entre las fuentes" : "{count} opciones disponibles",
        ),
        { count: available },
      )),
    );
    button.addEventListener("click", () => {
      method = value;
      render();
      app.querySelector(`[data-method="${value}"]`)?.focus();
    });
    return button;
  }

  function providerCard(item) {
    const card = element("article", "donation-provider");
    const top = element("div", "donation-provider__top");
    const mark = element("span", "donation-provider__mark");
    const brand = brandIcon(item.icon);
    mark.append(brand ?? icon(item.icon ?? "heart"));
    mark.classList.toggle("has-brand", Boolean(brand));
    top.append(mark);
    if (item.recommended) {
      top.append(element("span", "donation-badge donation-badge--recommended",
        t("support.recommended", "Recomendado")));
    }
    card.append(top);
    card.append(element("h3", null, item.name));
    const kindKey = { "one-time": "support.kindOneTime", recurring: "support.kindRecurring", both: "support.kindBoth" }[item.kind];
    if (kindKey) card.append(element("p", "donation-provider__kind", t(kindKey, "")));
    const note = localized(item.note) || (item.noteKey ? t(item.noteKey, "") : "");
    if (note) card.append(element("p", "donation-provider__note", note));
    const action = element("a", "btn btn--primary");
    action.append(icon("arrow"), element("span", null,
      text(t("support.continueWith", "Continuar con {provider}"), { provider: item.name })));
    action.href = item.url;
    action.target = "_blank";
    action.rel = "noopener noreferrer";
    card.append(action);
    card.append(element("p", "donation-provider__external", t("support.external", "Sitio externo · pestaña nueva ↗")));
    return card;
  }

  function onlinePanel(items) {
    const panel = element("div", "donation-provider-grid");
    items.forEach((item) => panel.append(providerCard(item)));
    return panel;
  }

  function cascadePanel(items) {
    if (!cascadeShares || cascadeShares.length !== items.length) {
      cascadeShares = proportionalIntegers(100, items.map((item) => Number(item.share) > 0 ? item.share : 1));
    }
    const panel = element("div", "donation-cascade");
    panel.append(element("p", "donation-cascade__intro", t("support.cascadeIntro",
      "Reparte una aportación entre los proyectos que hacen posible esta biblioteca.")));

    const amountRow = element("div", "donation-cascade__amount-row");
    const amountLabel = element("label", null, t("support.cascadeAmount", "Importe orientativo"));
    amountLabel.htmlFor = "donation-cascade-amount";
    const amount = element("input", "donation-cascade-amount");
    amount.id = "donation-cascade-amount";
    amount.type = "number";
    amount.min = "0";
    amount.step = "0.01";
    amount.inputMode = "decimal";
    amount.value = String(cascadeAmount);
    const currency = element("span", "donation-cascade__currency", config.cascade?.currency ?? "USD");
    amountRow.append(amountLabel, amount, currency);
    panel.append(amountRow);

    const tools = element("div", "donation-actions donation-cascade__tools");
    const equal = element("button", "btn btn--secondary");
    equal.type = "button";
    equal.append(icon("repeat"), element("span", null, t("support.cascadeEqual", "Reparto equitativo")));
    const normalize = element("button", "btn btn--secondary");
    normalize.type = "button";
    normalize.append(icon("cascade"), element("span", null, t("support.cascadeNormalize", "Ajustar a 100 %")));
    tools.append(equal, normalize);
    panel.append(tools);

    const bar = element("div", "donation-cascade__bar");
    bar.setAttribute("aria-hidden", "true");
    const segments = items.map(() => {
      const segment = element("span");
      bar.append(segment);
      return segment;
    });
    panel.append(bar);

    const list = element("div", "donation-cascade__list");
    const sliders = [];
    const outputs = [];
    const amounts = [];
    const links = [];
    items.forEach((item, index) => {
      const card = element("article", "donation-cascade-card");
      const heading = element("div", "donation-cascade-card__heading");
      const mark = element("span", "donation-cascade-card__icon");
      const brand = brandIcon(item.icon);
      mark.append(brand ?? icon(item.icon ?? "heart"));
      mark.classList.toggle("has-brand", Boolean(brand));
      heading.append(mark, element("h3", null, item.name));
      card.append(heading);
      const description = localized(item.description) || (item.descriptionKey ? t(item.descriptionKey, "") : "");
      if (description) card.append(element("p", "donation-cascade-card__description", description));

      const shareLabel = element("label");
      const sliderId = `donation-cascade-share-${index}`;
      shareLabel.htmlFor = sliderId;
      shareLabel.append(element("span", null, t("support.cascadeShare", "Porcentaje")));
      const output = element("output", "donation-cascade-card__share");
      output.htmlFor = sliderId;
      shareLabel.append(output);
      const slider = element("input", "donation-cascade-card__slider");
      slider.id = sliderId;
      slider.type = "range";
      slider.min = "0";
      slider.max = "100";
      slider.step = "1";
      slider.value = String(cascadeShares[index]);
      slider.setAttribute("aria-label", `${item.name} — ${t("support.cascadeShare", "Porcentaje")}`);
      card.append(shareLabel, slider);

      const footer = element("div", "donation-cascade-card__footer");
      const allocated = element("strong", "donation-cascade-card__amount");
      const link = element("a", "btn btn--secondary");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.append(icon("arrow"), element("span", null, text(t("support.cascadeDonate", "Donar a {name}"), { name: item.name })));
      link.addEventListener("click", (event) => {
        if (link.getAttribute("aria-disabled") === "true") event.preventDefault();
      });
      footer.append(allocated, link);
      card.append(footer);
      list.append(card);
      sliders.push(slider);
      outputs.push(output);
      amounts.push(allocated);
      links.push(link);
      slider.addEventListener("input", () => {
        cascadeShares[index] = Number(slider.value);
        update();
      });
    });
    panel.append(list);

    const status = element("p", "donation-cascade__status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const small = element("p", "donation-cascade__small", t("support.cascadeSmall",
      "Con importes pequeños, las comisiones y mínimos pueden superar el reparto. Considera elegir menos proyectos."));
    const note = element("p", "donation-cascade__note", t("support.cascadeNote",
      "No es un cobro automático: completarás cada donación en la web oficial. Los importes no incluyen comisiones ni cambios de divisa."));
    panel.append(status, small, note);

    function update() {
      const sum = cascadeShares.reduce((acc, value) => acc + value, 0);
      const cents = Math.max(0, Math.round(cascadeAmount * 100));
      const allocations = sum === 100
        ? proportionalIntegers(cents, cascadeShares).map((value) => value / 100)
        : cascadeShares.map((value) => cascadeAmount * value / 100);
      sliders.forEach((slider, index) => {
        const share = cascadeShares[index];
        slider.value = String(share);
        outputs[index].textContent = `${share} %`;
        amounts[index].textContent = cascadeMoney(allocations[index]);
        segments[index].style.width = `${share}%`;
        const disabled = cascadeAmount <= 0 || share <= 0;
        links[index].setAttribute("aria-disabled", String(disabled));
        links[index].tabIndex = disabled ? -1 : 0;
      });
      status.classList.toggle("is-error", sum !== 100);
      status.textContent = sum === 100
        ? text(t("support.cascadeTotal", "Reparto: {total} · {percent} %"), {
          total: cascadeMoney(cascadeAmount), percent: sum,
        })
        : text(t("support.cascadeInvalid", "El reparto suma {percent} %. Debe sumar 100 %."), { percent: sum });
      small.hidden = !(cascadeAmount > 0 && cascadeAmount < 5);
    }

    equal.addEventListener("click", () => {
      cascadeShares = proportionalIntegers(100, items.map(() => 1));
      update();
    });
    normalize.addEventListener("click", () => {
      cascadeShares = proportionalIntegers(100, cascadeShares);
      update();
    });
    amount.addEventListener("input", () => {
      cascadeAmount = Math.max(0, Number(amount.value) || 0);
      update();
    });
    update();
    return panel;
  }

  function cryptoDetail(channel) {
    const address = channel.address.trim();
    const uri = paymentUri(channel);
    const detail = element("article", "donation-crypto-detail");
    const visual = element("div", "donation-crypto-visual");
    const qr = element("div", "donation-qr");
    const hasQr = renderQr(qr, uri ?? address, text(t("support.qrLabel", "Código QR para donar {asset} por {network}"), {
      asset: channel.symbol, network: channel.network,
    }));
    if (hasQr) {
      const caption = element("p", "donation-crypto-visual__caption");
      caption.append(icon("qr"), element("span", null, t("support.scan", "Escanea con tu cartera")));
      visual.append(qr, caption);
      detail.append(visual);
    }

    const content = element("div", "donation-crypto-content");
    const title = element("div", "donation-crypto-title");
    const titleMark = element("span", "donation-crypto-title__mark");
    const titleBrand = brandIcon(channel.icon);
    titleMark.append(titleBrand ?? document.createTextNode(channel.mark || channel.symbol));
    titleMark.classList.toggle("has-brand", Boolean(titleBrand));
    title.append(titleMark, element("h3", null, `${channel.name} · ${channel.symbol}`));
    content.append(title);
    content.append(element("p", "donation-crypto-network", text(t("support.network", "Red: {network}"), {
      network: channel.network,
    })));
    content.append(element("code", "donation-address", address));

    const status = element("p", "donation-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const actions = element("div", "donation-actions");
    actions.append(copyButton(address, status));
    if (uri) {
      const wallet = element("a", "btn btn--secondary");
      wallet.href = uri;
      wallet.append(icon("wallet"), element("span", null, t("support.openWallet", "Abrir cartera")));
      actions.append(wallet);
    }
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
      const token = element("details", "donation-token");
      const summary = element("summary");
      summary.append(icon("shield"), element("span", null, t("support.contractTitle", "Contrato del token")));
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

  function cryptoPanel(items) {
    const panel = element("div");
    panel.append(element("p", "donation-choose-crypto", t("support.chooseCrypto", "Elige el activo y la red:")));
    const options = element("div", "donation-crypto-options");
    options.setAttribute("role", "group");
    options.setAttribute("aria-label", t("support.chooseCrypto", "Elige el activo y la red:"));
    items.forEach((channel, index) => {
      const button = element("button", "donation-crypto-option");
      button.type = "button";
      button.dataset.channel = String(index);
      button.setAttribute("aria-pressed", String(index === selectedCrypto));
      button.classList.toggle("is-selected", index === selectedCrypto);
      const optionMark = element("span", "donation-crypto-option__mark");
      const optionBrand = brandIcon(channel.icon);
      optionMark.append(optionBrand ?? document.createTextNode(channel.mark || channel.symbol));
      optionMark.classList.toggle("has-brand", Boolean(optionBrand));
      button.append(
        optionMark,
        element("strong", null, `${channel.name} · ${channel.symbol}`),
        element("span", null, channel.network),
      );
      button.addEventListener("click", () => {
        selectedCrypto = index;
        render();
        app.querySelector(`[data-channel="${index}"]`)?.focus();
      });
      options.append(button);
    });
    panel.append(options, cryptoDetail(items[selectedCrypto]));
    return panel;
  }

  function renderImpact() {
    const root = document.querySelector("[data-donation-impact]");
    root.replaceChildren();
    const items = Array.isArray(config.impact) ? config.impact : [];
    items.forEach((item) => {
      if (!item) return;
      const title = localized(item.title) || (item.titleKey ? t(item.titleKey, "") : "");
      const body = localized(item.text) || (item.textKey ? t(item.textKey, "") : "");
      if (!title && !body) return;
      const card = element("article", "donation-impact__card");
      const mark = element("span", "donation-impact__icon");
      mark.append(icon(item.icon ?? "heart"));
      card.append(mark, element("h3", null, title), element("p", null, body));
      root.append(card);
    });
    root.hidden = !root.children.length;
  }

  function renderIdentity() {
    document.title = text(t("support.docTitle", "Apoyar {project}"), { project });
    document.querySelector('meta[name="description"]').content = text(
      t("support.description", "Cómo apoyar {project}: gratis, sin anuncios, open source."), { project },
    );
    document.querySelector("[data-donation-title]").textContent = text(
      t("support.heading", "Apoyar {project}"), { project },
    );
    document.querySelector("[data-donation-intro]").textContent = text(
      t("support.intro", "{project} es gratis, sin anuncios y de código abierto. Quien quiera sostenerlo puede hacerlo aquí, de forma voluntaria y aparte."),
      { project },
    );
    document.querySelector("[data-donation-purpose]").textContent = localized(config.purpose) || t("support.why", "");
    document.querySelector("[data-donation-mark]").textContent = typeof config.mark === "string" && config.mark.trim()
      ? config.mark.trim() : project.slice(0, 1).toUpperCase();
    if (typeof config.accent === "string" && config.accent.trim() && CSS.supports("color", config.accent.trim())) {
      document.querySelector(".donation-page").style.setProperty("--donation-accent", config.accent.trim());
    }
    document.querySelector("[data-donation-art]").replaceChildren(icon("heart"));
    renderImpact();
    const safetyIcons = ["shield", "check", "globe"];
    document.querySelectorAll("#donation-safety li").forEach((item, index) => {
      const value = item.textContent;
      item.replaceChildren(icon(safetyIcons[index] ?? "check"), element("span", null, value));
    });
  }

  function render() {
    renderIdentity();
    const links = paymentLinks();
    const cascade = cascadeRecipients();
    const crypto = channels();
    app.replaceChildren();
    empty.replaceChildren();
    appendTemplate(empty, t("support.empty", "Todavía no hay un canal de pago fijo. Si quieres ayudar ahora, escribe a {contact}."), {
      contact: contactLink(),
    });
    app.hidden = links.length + cascade.length + crypto.length === 0;
    empty.hidden = !app.hidden;
    safety.hidden = crypto.length === 0;
    if (app.hidden) return;

    if (method === "online" && !links.length) method = null;
    if (method === "cascade" && !cascade.length) method = null;
    if (method === "crypto" && !crypto.length) method = null;
    method ??= links.length ? "online" : cascade.length ? "cascade" : "crypto";
    selectedCrypto = Math.min(selectedCrypto, crypto.length - 1);

    const availableMethods = [links.length > 0, cascade.length > 0, crypto.length > 0].filter(Boolean).length;
    if (availableMethods > 1) {
      const methods = element("div", "donation-methods");
      methods.setAttribute("role", "group");
      methods.setAttribute("aria-label", t("support.howTitle", "Cómo ayudar"));
      if (links.length) methods.append(methodButton("online", links.length));
      if (cascade.length) methods.append(methodButton("cascade", cascade.length));
      if (crypto.length) methods.append(methodButton("crypto", crypto.length));
      app.append(methods);
    }

    const steps = element("ol", "donation-steps");
    [
      t("support.stepChoose", "Elige cómo ayudar"),
      t("support.stepDetails", "Selecciona el canal"),
      t("support.stepConfirm", "Confirma en el sitio o cartera"),
    ].forEach((label, index) => {
      const step = element("li");
      step.append(element("span", "donation-steps__number", String(index + 1)), element("span", null, label));
      steps.append(step);
    });
    app.append(steps);

    const panel = element("section", "donation-method-panel");
    panel.id = "donation-method-panel";
    const methodKey = method === "online" ? "support.online" : method === "cascade" ? "support.cascade" : "support.crypto";
    panel.setAttribute("aria-label", t(methodKey, ""));
    panel.append(method === "online" ? onlinePanel(links) : method === "cascade" ? cascadePanel(cascade) : cryptoPanel(crypto));
    app.append(panel);
  }

  document.addEventListener("scrollia:lang", render);
  render();
})();
