(() => {
  const config = window.DONATIONS_CONFIG ?? {};
  const project = typeof config.projectName === "string" && config.projectName.trim()
    ? config.projectName.trim() : "Scrollia";
  const app = document.querySelector("#donation-app");
  const empty = document.querySelector("#donation-empty");
  const safety = document.querySelector("#donation-safety");
  let method = null;
  let selectedCrypto = 0;

  const t = (key, fallback) => window.scrolliaI18n?.t(key) ?? fallback;
  const text = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");

  function localized(value) {
    if (typeof value === "string") return value.trim();
    if (!value || typeof value !== "object" || Array.isArray(value)) return "";
    const lang = window.scrolliaI18n?.lang() ?? "en";
    const selected = value[lang] ?? value[lang.split("-")[0]] ?? value.en ?? Object.values(value)[0];
    return typeof selected === "string" ? selected.trim() : "";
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

  function copyButton(value, status, memo = false) {
    const button = element("button", "btn btn--secondary",
      t(memo ? "support.copyMemo" : "support.copyAddress", memo ? "Copiar memo" : "Copiar dirección"));
    button.type = "button";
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
    button.append(
      element("span", "donation-method__mark", online ? "↗" : "₿"),
      element("strong", null, t(online ? "support.online" : "support.crypto", online ? "Pago online" : "Cripto")),
      element("span", "donation-method__detail", text(
        t(online ? "support.onlineDetail" : "support.cryptoDetail",
          online ? "Tarjeta o servicio de pago" : "{count} opciones disponibles"),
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
    top.append(element("span", "donation-provider__mark", item.name.slice(0, 1).toUpperCase()));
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
    const action = element("a", "btn btn--primary", text(t("support.continueWith", "Continuar con {provider}"), {
      provider: item.name,
    }));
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
      visual.append(qr, element("p", "donation-crypto-visual__caption", t("support.scan", "Escanea con tu cartera")));
      detail.append(visual);
    }

    const content = element("div", "donation-crypto-content");
    content.append(element("h3", null, `${channel.name} · ${channel.symbol}`));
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
      const wallet = element("a", "btn btn--secondary", t("support.openWallet", "Abrir cartera"));
      wallet.href = uri;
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
      memoActions.append(copyButton(memo, status, true));
      content.append(memoActions);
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
      button.append(
        element("span", "donation-crypto-option__mark", channel.mark || channel.symbol),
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
  }

  function render() {
    renderIdentity();
    const links = paymentLinks();
    const crypto = channels();
    app.replaceChildren();
    empty.replaceChildren();
    appendTemplate(empty, t("support.empty", "Todavía no hay un canal de pago fijo. Si quieres ayudar ahora, escribe a {contact}."), {
      contact: contactLink(),
    });
    app.hidden = links.length + crypto.length === 0;
    empty.hidden = !app.hidden;
    safety.hidden = crypto.length === 0;
    if (app.hidden) return;

    if (method === "online" && !links.length) method = null;
    if (method === "crypto" && !crypto.length) method = null;
    method ??= links.length ? "online" : "crypto";
    selectedCrypto = Math.min(selectedCrypto, crypto.length - 1);

    if (links.length && crypto.length) {
      const methods = element("div", "donation-methods");
      methods.setAttribute("role", "group");
      methods.setAttribute("aria-label", t("support.howTitle", "Cómo ayudar"));
      methods.append(methodButton("online", links.length), methodButton("crypto", crypto.length));
      app.append(methods);
    }

    const panel = element("section", "donation-method-panel");
    panel.id = "donation-method-panel";
    panel.setAttribute("aria-label", t(method === "online" ? "support.online" : "support.crypto", ""));
    panel.append(method === "online" ? onlinePanel(links) : cryptoPanel(crypto));
    app.append(panel);
  }

  document.addEventListener("scrollia:lang", render);
  render();
})();
